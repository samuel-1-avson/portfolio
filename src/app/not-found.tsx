import PageTransition from "@/components/motion/PageTransition";
import { ButtonLink, Container } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <PageTransition>
      <Container className="flex min-h-[70svh] flex-col justify-center py-24">
        <h1 className="text-display font-semibold">This page doesn’t exist.</h1>
        <p className="mt-5 max-w-[44ch] text-lede text-muted">The link may come from an older version of the site.</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href="/">Home</ButtonLink>
          <ButtonLink href="/work" variant="secondary">
            Browse work
          </ButtonLink>
        </div>
      </Container>
    </PageTransition>
  );
}
