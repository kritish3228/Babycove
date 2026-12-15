export type ProductImageUploadTarget = {
  uploadUrl: string;
  imageUrl: string;
  storageKey: string;
};

export interface ProductImageStorage {
  createUploadTarget(input: {
    fileName: string;
    contentType: string;
  }): Promise<ProductImageUploadTarget>;
  deleteImage(storageKey: string): Promise<void>;
}
