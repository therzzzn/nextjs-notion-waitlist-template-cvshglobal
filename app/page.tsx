"use client";

import { toast } from "sonner";
import { useState } from "react";
import CTA from "@/components/cta";
import Form from "@/components/form";
import Particles from "@/components/ui/particles";
import Header from "@/components/header";
import Footer from "@/components/footer";

export default function Home() {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [website, setWebsite] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
  };

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  const handleWebsiteChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setWebsite(event.target.value);
  };

  const isValidEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  };

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim()) {
      toast.error("Please enter your name and email address.");
      return;
    }

    if (!isValidEmail(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, website }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        toast.error(
          typeof data.error === "string"
            ? data.error
            : "Could not save your signup. Please try again.",
        );
        return;
      }

      toast.success(
        typeof data.message === "string"
          ? data.message
          : "You're on the list. We'll be in touch.",
      );

      if (!data.duplicate) {
        setName("");
      }
      setEmail("");
      setWebsite("");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center overflow-x-clip pt-16 md:pt-24">
      <section className="flex w-full flex-col items-center px-5 sm:px-6 lg:px-8">
        <Header />

        <CTA />

        <Form
          name={name}
          email={email}
          website={website}
          handleNameChange={handleNameChange}
          handleEmailChange={handleEmailChange}
          handleWebsiteChange={handleWebsiteChange}
          handleSubmit={handleSubmit}
          loading={loading}
        />
      </section>

      <Footer />

      <Particles
        quantityDesktop={120}
        quantityMobile={50}
        ease={80}
        size={0.35}
        color={"#FFFFFF"}
        refresh
      />
    </main>
  );
}
