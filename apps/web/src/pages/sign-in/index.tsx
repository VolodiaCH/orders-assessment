import { useState, type SubmitEvent } from "react";
import { Navigate } from "react-router-dom";
import { useCustomer } from "../../hooks/use-customer";
import { MOCK_CUSTOMERS } from "../../mock/customers";
import { SignInView } from "./SignInView";

export default function SignInPage() {
  const { isSignedIn, signInByEmail } = useCustomer();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (isSignedIn) {
    return <Navigate to="/" replace />;
  }

  const handleSignIn = (targetEmail: string) => {
    const trimmed = targetEmail.trim();
    if (!trimmed) {
      setError("Please enter a customer email.");
      return;
    }

    const result = signInByEmail(trimmed);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError(null);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSignIn(email);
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
      error={error}
      availableCustomers={MOCK_CUSTOMERS}
      onEmailChange={handleEmailChange}
      onSubmit={handleSubmit}
      onQuickSignIn={handleSignIn}
    />
  );
}
