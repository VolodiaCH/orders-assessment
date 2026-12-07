import { useState, type SubmitEvent } from "react";
import { Navigate } from "react-router-dom";
import type { ProductCategory } from "@orders/shared";
import { useCustomer } from "../../hooks/use-customer";
import { ProfileView, type CouponCategoryOption } from "./ProfileView";

function toProductCategory(option: CouponCategoryOption): ProductCategory {
  return option === "all" ? null : option;
}

export default function ProfilePage() {
  const {
    currentCustomer,
    isSignedIn,
    addCoupon,
    toggleCouponExpired,
    removeCoupon,
  } = useCustomer();

  const [code, setCode] = useState("");
  const [discountPercentage, setDiscountPercentage] = useState("10");
  const [category, setCategory] = useState<CouponCategoryOption>("all");
  const [expired, setExpired] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isSignedIn || !currentCustomer) {
    return <Navigate to="/sign-in" replace />;
  }

  const handleCodeChange = (value: string) => {
    setCode(value);
    if (formError) {
      setFormError(null);
    }
  };

  const handleDiscountPercentageChange = (value: string) => {
    setDiscountPercentage(value);
    if (formError) {
      setFormError(null);
    }
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedDiscount = discountPercentage.trim();
    const parsedDiscount = Number(trimmedDiscount);
    if (trimmedDiscount === "" || !Number.isFinite(parsedDiscount)) {
      setFormError(
        "Discount percentage must be a whole number between 1 and 100.",
      );
      return;
    }

    const result = addCoupon({
      code,
      discountPercentage: parsedDiscount,
      category: toProductCategory(category),
      expired,
    });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    setCode("");
    setDiscountPercentage("10");
    setCategory("all");
    setExpired(false);
    setFormError(null);
  };

  return (
    <ProfileView
      customer={currentCustomer}
      code={code}
      discountPercentage={discountPercentage}
      category={category}
      expired={expired}
      formError={formError}
      onCodeChange={handleCodeChange}
      onDiscountPercentageChange={handleDiscountPercentageChange}
      onCategoryChange={setCategory}
      onExpiredChange={setExpired}
      onSubmit={handleSubmit}
      onToggleCouponExpired={toggleCouponExpired}
      onRemoveCoupon={removeCoupon}
    />
  );
}
