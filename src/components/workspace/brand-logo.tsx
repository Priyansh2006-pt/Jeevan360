import { Jeevan360Wordmark } from "@/components/brand/jeevan360-logo";

export function BrandLogo({
  variant = "dark",
  showTagline = true,
}: {
  variant?: "dark" | "light";
  showTagline?: boolean;
}) {
  return (
    <Jeevan360Wordmark
      variant={variant}
      showTagline={showTagline}
      size="md"
    />
  );
}
