import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isCheckoutSessionId,
  isChapaOnboardingTransactionReference,
  isSellerPaymentCountry,
  isSafeOnboardingDestination,
  onboardingReturnPath,
  splitCartByPaymentChannel,
} from "@/lib/seller-onboarding-journey";
import type { SellerPackageCartItem } from "@/lib/seller-package-cart";

const line = (planId: string, price: number, currency: "ETB" | "USD"): SellerPackageCartItem => ({
  marketId: planId,
  planId,
  billingPeriod: "monthly",
  price,
  currency,
});

describe("seller onboarding journey", () => {
  it("groups paid catalog currencies for provider conversion and keeps free separate", () => {
    const groups = splitCartByPaymentChannel([
      line("intl", 49, "USD"),
      line("local", 1500, "ETB"),
      line("free", 0, "ETB"),
    ]);
    assert.deepEqual(groups.STRIPE.map(item => item.planId), ["intl"]);
    assert.deepEqual(groups.LOCAL.map(item => item.planId), ["local"]);
    assert.deepEqual(groups.FREE.map(item => item.planId), ["free"]);
  });

  it("returns from Stripe to the onboarding form with the session template unencoded", () => {
    assert.equal(
      onboardingReturnPath("/onboarding/local-ecommerce"),
      "/onboarding/local-ecommerce?checkout_session={CHECKOUT_SESSION_ID}",
    );
    assert.equal(
      onboardingReturnPath("/onboarding/international-b2b?market=africa&checkout_session=cs_test_old#form"),
      "/onboarding/international-b2b?market=africa&checkout_session={CHECKOUT_SESSION_ID}",
    );
  });

  it("only accepts onboarding destinations on this site", () => {
    assert.equal(isSafeOnboardingDestination("/onboarding/local-b2b?streams=local_b2b"), true);
    assert.equal(isSafeOnboardingDestination("//evil.example/onboarding/"), false);
    assert.equal(isSafeOnboardingDestination("https://evil.example/onboarding/x"), false);
    assert.equal(isSafeOnboardingDestination("/onboarding/\\evil.example"), false);
    assert.equal(isSafeOnboardingDestination("/mydashboard"), false);
  });

  it("recognises Stripe Checkout session ids", () => {
    assert.equal(isCheckoutSessionId("cs_test_a1B2c3D4e5F6g7H8"), true);
    assert.equal(isCheckoutSessionId("cs_live_a1B2c3D4e5F6g7H8"), true);
    assert.equal(isCheckoutSessionId("{CHECKOUT_SESSION_ID}"), false);
    assert.equal(isCheckoutSessionId("pi_123"), false);
    assert.equal(isCheckoutSessionId(undefined), false);
  });

  it("only recognises seller-onboarding Chapa transaction references", () => {
    assert.equal(isChapaOnboardingTransactionReference("te-onboard-12345678-1234-1234-1234-123456789abc"), true);
    assert.equal(isChapaOnboardingTransactionReference("te-pkg-12345678-1234-1234-1234-123456789abc"), false);
    assert.equal(isChapaOnboardingTransactionReference("te-onboard-short"), false);
    assert.equal(isChapaOnboardingTransactionReference(undefined), false);
  });

  it("recognises valid world-country choices", () => {
    assert.equal(isSellerPaymentCountry("ET"), true);
    assert.equal(isSellerPaymentCountry("US"), true);
    assert.equal(isSellerPaymentCountry("KE"), true);
    assert.equal(isSellerPaymentCountry("INTERNATIONAL"), false);
  });

  it("routes the 3 global marketplace options through Stripe development payments", () => {
    const globalPackages = [
      line("international_b2b", 50, "USD"),
      line("africa_regional", 45, "USD"),
      line("global_market", 60, "USD"),
    ];
    const grouped = splitCartByPaymentChannel(globalPackages);
    assert.equal(grouped.STRIPE.length, 3);
    assert.equal(grouped.LOCAL.length, 0);
    assert.equal(grouped.FREE.length, 0);
  });

  it("routes local marketplace options through local payment channel", () => {
    const localPackages = [
      line("local_market", 1500, "ETB"),
      line("local_b2b", 2500, "ETB"),
    ];
    const grouped = splitCartByPaymentChannel(localPackages);
    assert.equal(grouped.STRIPE.length, 0);
    assert.equal(grouped.LOCAL.length, 2);
    assert.equal(grouped.FREE.length, 0);
  });

  it("ensures Stripe is designated for development mode only", () => {
    const secretKey = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_TEST_SECRET_KEY || "sk_test_mock";
    assert.ok(
      secretKey.startsWith("sk_test_"),
      "Stripe secret key must use development test mode prefix (sk_test_)",
    );
  });
});

