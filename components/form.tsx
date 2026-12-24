import { ChangeEvent } from "react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { EnhancedButton } from "@/components/ui/enhanced-btn";
import { containerVariants, itemVariants } from "@/lib/animation-variants";

interface FormProps {
  name: string;
  email: string;
  website: string;
  handleNameChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handleEmailChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handleWebsiteChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handleSubmit: () => void;
  loading: boolean;
}

function ArrowRight() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export default function Form({
  name,
  email,
  website,
  handleNameChange,
  handleEmailChange,
  handleWebsiteChange,
  handleSubmit,
  loading,
}: FormProps) {
  return (
    <motion.form
      className="relative mt-8 flex w-full max-w-[24rem] flex-col gap-3"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}>
      <motion.div variants={itemVariants}>
        <Input
          type="text"
          name="name"
          placeholder="Your Name"
          aria-label="Your name"
          autoComplete="name"
          maxLength={80}
          value={name}
          onChange={handleNameChange}
        />
      </motion.div>
      <motion.div variants={itemVariants}>
        <Input
          type="email"
          name="email"
          placeholder="Your Email Address"
          aria-label="Your email address"
          autoComplete="email"
          maxLength={254}
          value={email}
          onChange={handleEmailChange}
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={handleWebsiteChange}
        />
      </div>

      <motion.div variants={itemVariants}>
        <EnhancedButton
          type="submit"
          variant="expandIcon"
          Icon={ArrowRight}
          iconPlacement="right"
          className="mt-2 w-full"
          disabled={loading}>
          {loading ? "Joining..." : "Join the waitlist"}
        </EnhancedButton>
      </motion.div>

      <motion.div
        variants={itemVariants}
        className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
        One email when we launch. Nothing more.
      </motion.div>
    </motion.form>
  );
}
