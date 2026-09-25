import assert from "node:assert/strict";
import test from "node:test";
import { buildTelegramRequest, businessHubConfigs, getBusinessHub, hubIntents, hubNeeds, TELEGRAM_COMMUNITY_URL, WHATSAPP_CONTACT_NUMBER } from "../features/business-hubs/hub-config";

test("business hub routing configuration", async (t) => {
  await t.test("defines every homepage hub with a unique route", () => {
    assert.equal(businessHubConfigs.length, 9);
    assert.equal(new Set(businessHubConfigs.map((hub) => hub.slug)).size, 9);
    assert.ok(businessHubConfigs.every((hub) => hub.cities.length > 1));
  });

  await t.test("includes the detailed China and U.S. pilot locations", () => {
    assert.ok(getBusinessHub("china")?.cities.includes("Guangzhou"));
    assert.ok(getBusinessHub("united-states")?.cities.includes("Washington, D.C."));
  });

  await t.test("provides product, service, traveler, and intent choices", () => {
    assert.deepEqual(hubNeeds.map((group) => group.label), ["Products", "Services", "Traveler marketplace"]);
    assert.ok(hubIntents.includes("I Am Traveling"));
  });

  await t.test("uses the approved TradeEthiopia Telegram community", () => {
    assert.equal(TELEGRAM_COMMUNITY_URL, "https://t.me/+1EcMSvRR7lVhMjZk");
    assert.equal(WHATSAPP_CONTACT_NUMBER, "251904944444");
  });

  await t.test("builds a structured post users can paste without a bot", () => {
    const request = buildTelegramRequest({ country: "China", city: "Guangzhou", category: "Human Hair", intent: "I Need Something" });
    assert.match(request, /CHINA ↔ ETHIOPIA COMMUNITY REQUEST/);
    assert.match(request, /Location: Guangzhou/);
    assert.match(request, /#China #Guangzhou #HumanHair #TradeEthiopia/);
  });
});
