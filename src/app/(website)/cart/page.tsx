import React, { Suspense } from "react";
import { CartView } from "@/features/website/Cart/components/CartView";

const CartPage = () => {
  return (
    <Suspense fallback={null}>
      <CartView />
    </Suspense>
  );
};

export default CartPage;
