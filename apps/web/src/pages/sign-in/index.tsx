import { useState, type SubmitEvent } from "react";
import { Navigate } from "react-router-dom";
import { useCustomer } from "../../hooks/use-customer";
import { SignInView } from "./SignInView";

export default function SignInPage() {
  const { isSignedIn, signInByEmail, customers, isLoadingCustomers, customersError } =
    useCustomer();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isSignedIn) {
    return <Navigate to="/" replace />;
  }

  const handleSignIn = async (targetEmail: string) => {
    const trimmed = targetEmail.trim();
    if (!trimmed) {
      setError("Please enter a customer email.");
      return;
    }

    setIsSubmitting(true);
    const result = await signInByEmail(trimmed);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError(null);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleSignIn(email);
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (error) {
      setError(null);
    }
  };

  return (
    <SignInView
      email={email}
      error={error ?? customersError}
      isSubmitting={isSubmitting}
      availableCustomers={customers}
      isLoadingCustomers={isLoadingCustomers}
      onEmailChange={handleEmailChange}
      onSubmit={handleSubmit}
      onQuickSignIn={(customerEmail) => void handleSignIn(customerEmail)}
    />
  );
}
