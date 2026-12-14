export type SellerRegistration = {
  shop_name: string;
  description: string;
};

export type SellerProfile = SellerRegistration & {
  id: number;
  status: "pending" | "active" | "suspend" | "reject";
};
