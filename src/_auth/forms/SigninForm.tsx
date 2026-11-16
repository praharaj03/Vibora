"use client";

import { SignIn } from "@clerk/nextjs";

export default function SigninForm() {
  return (
    <div className="my-auto flex w-full max-w-[420px] shrink-0 flex-col items-center gap-8 px-4">
      <img src="/assets/images/vibora-logo.svg" alt="Vibora" width={171} height={36} />
      <SignIn path="/sign-in" routing="path" signUpUrl="/sign-up" />
    </div>
  );
}
