import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <section className="flex flex-1 flex-col items-center overflow-y-auto py-10">
        {children}
      </section>
      <img
        src="/assets/images/vibora-collage.svg"
        alt="A collage of shared photos"
        className="hidden h-screen w-1/2 object-cover xl:block"
      />
    </>
  );
}
