"use client";

import RegistrationForm from "@/components/RegistrationForm";

export default function RegisterClient() {
  return (
    <RegistrationForm
      endpoint="/api/register"
      submitLabel="Get my entry pass"
      onDone={({ url }) => {
        window.location.assign(url);
        return new Promise(() => {}); // stay busy until the pass opens
      }}
    />
  );
}
