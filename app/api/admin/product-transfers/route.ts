import { NextResponse } from "next/server";
import type { Prisma } from "@/app/generated/prisma/client";

import prisma from "@/lib/prisma";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import { requireAdminApi } from "@/lib/require-admin";
import {
  productTransferSchema,
  type ProductTransferInput,
} from "@/lib/validation/product-transfer";

type Marketplace = ProductTransferInput["sourceMarketplace"];

type CanonicalProduct = {
  title: string;
  description: string | null;
  category: string;
  categoryId: number | null;
  price: string;
  currency: string;
  quantity: string | null;
  location: string | null;
  image: string;
  images: string[];
  contact: string | null;
  email: string | null;
  seller: string | null;
  country: string | null;
  countryCode: string | null;
  moq: string | null;
  unit: string | null;
  quality: string | null;
  paymentTerm: string | null;
  userId: string | null;
  companyId: string | null;
};

function imageList(value: Prisma.JsonValue, fallback?: string | null): string[] {
  const images = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  if (fallback && !images.includes(fallback)) images.unshift(fallback);
  return images;
}

async function loadSource(tx: Prisma.TransactionClient, marketplace: Marketplace, id: string): Promise<CanonicalProduct> {
  if (marketplace === "INTERNATIONAL_B2B") {
    const product = await tx.b2bProduct.findUnique({
      where: { id },
      include: { company: { select: { displayName: true } }, user: { select: { name: true } } },
    });
    if (!product) throw new Error("Source product was not found.");
    return {
      title: product.productName,
      description: product.description,
      category: String(product.categoryId ?? 1),
      categoryId: product.categoryId,
      price: product.price || "Contact for Price",
      currency: product.currency,
      quantity: product.quantity,
      location: product.location || product.destination,
      image: product.image || "",
      images: imageList(product.images, product.image),
      contact: product.contact,
      email: product.email,
      seller: product.company?.displayName || product.user?.name || null,
      country: null,
      countryCode: null,
      moq: product.quantity,
      unit: null,
      quality: product.quality,
      paymentTerm: product.paymentTerm,
      userId: product.userId,
      companyId: product.companyId,
    };
  }

  if (marketplace === "LOCAL_B2B" || marketplace === "LOCAL_B2C") {
    const expectedTrack = marketplace === "LOCAL_B2B" ? "B2B_WHOLESALE" : "B2C_RETAIL";
    const product = await tx.localProduct.findFirst({
      where: { id, track: expectedTrack },
      include: { company: { select: { displayName: true } }, user: { select: { name: true } } },
    });
    if (!product) throw new Error("Source product was not found in the selected local marketplace.");
    return {
      title: product.title,
      description: product.description || product.subtitle,
      category: product.category,
      categoryId: null,
      price: product.price,
      currency: product.currency,
      quantity: product.moq,
      location: product.city || product.district,
      image: product.image,
      images: imageList(product.images, product.image),
      contact: product.contact,
      email: product.email,
      seller: product.sellerCompany || product.sellerName || product.company?.displayName || product.user?.name || null,
      country: "Ethiopia",
      countryCode: "et",
      moq: product.moq,
      unit: product.unit,
      quality: product.condition,
      paymentTerm: null,
      userId: product.userId,
      companyId: product.companyId,
    };
  }

  const product = await tx.africaProduct.findUnique({ where: { id } });
  if (!product) throw new Error("Source Africa product was not found.");
  return {
    title: product.title,
    description: product.description,
    category: product.category,
    categoryId: null,
    price: product.price,
    currency: "USD",
    quantity: product.moq,
    location: product.country,
    image: product.image,
    images: product.image ? [product.image] : [],
    contact: product.productUrl,
    email: null,
    seller: product.seller,
    country: product.country,
    countryCode: product.countryCode,
    moq: product.moq,
    unit: null,
    quality: null,
    paymentTerm: null,
    userId: null,
    companyId: null,
  };
}

async function createDestination(
  tx: Prisma.TransactionClient,
  destination: Marketplace,
  source: CanonicalProduct,
  overrides: ProductTransferInput["overrides"],
) {
  const title = overrides?.title || source.title;
  const category = overrides?.category || source.category;
  const contact = overrides?.contact || source.contact;
  const location = overrides?.location || source.location;
  const seller = overrides?.seller || source.seller;

  if (destination === "INTERNATIONAL_B2B") {
    if (!contact) throw new Error("A supplier contact is required for International B2B.");
    return tx.b2bProduct.create({
      data: {
        productName: title,
        description: source.description,
        quality: source.quality,
        categoryId: overrides?.categoryId || source.categoryId || 1,
        price: source.price,
        priceAmount: parsePriceAmount(source.price),
        currency: source.currency,
        quantity: source.quantity || source.moq,
        destination: location,
        location,
        image: source.image || null,
        images: source.images,
        paymentTerm: source.paymentTerm || "Negotiable",
        contact,
        email: source.email,
        userId: source.userId,
        status: "APPROVED",
      },
      select: { id: true },
    });
  }

  if (destination === "LOCAL_B2B" || destination === "LOCAL_B2C") {
    if (!contact) throw new Error("A direct-call phone number is required for a local marketplace listing.");
    if (!source.image) throw new Error("A primary image is required for a local marketplace listing.");
    return tx.localProduct.create({
      data: {
        track: destination === "LOCAL_B2B" ? "B2B_WHOLESALE" : "B2C_RETAIL",
        title,
        subtitle: source.description,
        description: source.description,
        brand: seller,
        category,
        city: location || "Addis Ababa",
        region: location || "Addis Ababa",
        condition: source.quality || "Brand New",
        price: source.price,
        priceAmount: parsePriceAmount(source.price),
        currency: source.currency,
        moq: source.moq || source.quantity,
        unit: source.unit,
        image: source.image,
        images: source.images,
        contact,
        sellerPhone: contact,
        email: source.email,
        sellerCompany: seller,
        sellerName: seller,
        userId: source.userId,
        status: "APPROVED",
      },
      select: { id: true },
    });
  }

  const country = overrides?.country || source.country;
  const countryCode = overrides?.countryCode || source.countryCode;
  if (!country || !countryCode || !seller) {
    throw new Error("Country, country code, and seller are required for an Africa marketplace listing.");
  }
  if (!source.image) throw new Error("A primary image is required for an Africa marketplace listing.");
  return tx.africaProduct.create({
    data: {
      title,
      price: source.price,
      priceAmount: parsePriceAmount(source.price),
      category,
      country,
      countryCode: countryCode.toLowerCase(),
      image: source.image,
      seller,
      productUrl: contact,
      moq: source.moq || source.quantity,
      description: source.description,
      status: "APPROVED",
    },
    select: { id: true },
  });
}

async function archiveSource(tx: Prisma.TransactionClient, marketplace: Marketplace, id: string) {
  if (marketplace === "INTERNATIONAL_B2B") {
    await tx.b2bProduct.update({ where: { id }, data: { status: "ARCHIVED" } });
  } else if (marketplace === "LOCAL_B2B" || marketplace === "LOCAL_B2C") {
    await tx.localProduct.update({ where: { id }, data: { status: "ARCHIVED" } });
  } else {
    await tx.africaProduct.update({ where: { id }, data: { status: "ARCHIVED" } });
  }
}

export async function GET() {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const transfers = await prisma.productMarketplaceTransfer.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ transfers });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const parsed = productTransferSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product transfer request.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const input = parsed.data;
      const source = await loadSource(tx, input.sourceMarketplace, input.sourceProductId);

      // A local-to-local move can preserve the listing id, saves, leads, and URL.
      if (
        input.mode === "MOVE" &&
        (input.sourceMarketplace === "LOCAL_B2B" || input.sourceMarketplace === "LOCAL_B2C") &&
        (input.destinationMarketplace === "LOCAL_B2B" || input.destinationMarketplace === "LOCAL_B2C")
      ) {
        const destination = await tx.localProduct.update({
          where: { id: input.sourceProductId },
          data: {
            track: input.destinationMarketplace === "LOCAL_B2B" ? "B2B_WHOLESALE" : "B2C_RETAIL",
            title: input.overrides?.title,
            category: input.overrides?.category,
            contact: input.overrides?.contact,
            city: input.overrides?.location,
          },
          select: { id: true },
        });
        const transfer = await tx.productMarketplaceTransfer.create({
          data: {
            mode: input.mode,
            sourceMarketplace: input.sourceMarketplace,
            sourceProductId: input.sourceProductId,
            destinationMarketplace: input.destinationMarketplace,
            destinationProductId: destination.id,
            createdByUserId: authResult.session.user.id,
            mappingSnapshot: { strategy: "TRACK_CHANGE", overrides: input.overrides || {} },
            completedAt: new Date(),
          },
        });
        return { transfer, destination };
      }

      const destination = await createDestination(tx, input.destinationMarketplace, source, input.overrides);
      if (input.mode === "MOVE") await archiveSource(tx, input.sourceMarketplace, input.sourceProductId);
      const transfer = await tx.productMarketplaceTransfer.create({
        data: {
          mode: input.mode,
          sourceMarketplace: input.sourceMarketplace,
          sourceProductId: input.sourceProductId,
          destinationMarketplace: input.destinationMarketplace,
          destinationProductId: destination.id,
          createdByUserId: authResult.session.user.id,
          mappingSnapshot: { strategy: "CROSS_MARKETPLACE_CLONE", overrides: input.overrides || {} },
          completedAt: new Date(),
        },
      });
      return { transfer, destination };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Product marketplace transfer failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Product transfer failed." },
      { status: 400 },
    );
  }
}
