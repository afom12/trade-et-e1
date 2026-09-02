export function buildProductGallery(
  primaryImage: string | null | undefined,
  additionalImages: readonly unknown[] = [],
) {
  return [primaryImage, ...additionalImages].filter(
    (image, index, images): image is string =>
      typeof image === "string" && image.trim().length > 0 && images.indexOf(image) === index,
  );
}
