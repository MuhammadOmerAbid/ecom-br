import { prisma } from '@/lib/prisma';
import { uploadImage, deleteImage } from '@/lib/cloudinary';

export const mediaService = {
  async uploadProductImage(productId: string, fileBuffer: Buffer, setPrimary = false) {
    const existing = await prisma.productImage.count({ where: { productId } });
    if (existing >= 10) throw new Error('Maximum 10 images per product');

    const { url, publicId } = await uploadImage(fileBuffer, 'decor/products');

    return prisma.productImage.create({
      data: {
        productId,
        url,
        publicId,
        isPrimary: setPrimary || existing === 0, // first image is always primary
        order: existing,
      },
    });
  },

  async deleteProductImage(imageId: string) {
    const image = await prisma.productImage.findUnique({ where: { id: imageId } });
    if (!image) throw new Error('Image not found');

    await deleteImage(image.publicId);
    await prisma.productImage.delete({ where: { id: imageId } });

    // If deleted image was primary, promote the next one
    if (image.isPrimary) {
      const next = await prisma.productImage.findFirst({
        where: { productId: image.productId },
        orderBy: { order: 'asc' },
      });
      if (next) {
        await prisma.productImage.update({ where: { id: next.id }, data: { isPrimary: true } });
      }
    }
  },

  async reorderImages(productId: string, orderedIds: string[]) {
    await Promise.all(
      orderedIds.map((id, index) =>
        prisma.productImage.update({ where: { id }, data: { order: index } })
      )
    );
  },

  async setPrimaryImage(imageId: string) {
    const image = await prisma.productImage.findUnique({ where: { id: imageId } });
    if (!image) throw new Error('Image not found');

    // Unset current primary
    await prisma.productImage.updateMany({
      where: { productId: image.productId, isPrimary: true },
      data: { isPrimary: false },
    });

    return prisma.productImage.update({ where: { id: imageId }, data: { isPrimary: true } });
  },
};
