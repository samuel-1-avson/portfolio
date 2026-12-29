import Image from "next/image";

/**
 * The still that stands in for a canvas. Shading is drawn with ink, so black on
 * white and white on black are two different pictures; CSS shows the one that
 * matches the surface and the browser skips the lazy one that is hidden. Set
 * `priority` when the picture is likely the largest thing on screen at first, with
 * `inverted` when it sits on a black band.
 */
export default function Poster({ name, priority = false, inverted = false, cover = false }: { name: string; priority?: boolean; inverted?: boolean; cover?: boolean }) {
  const fit = cover ? "object-cover" : "object-contain";
  const first = { loading: "eager", fetchPriority: "high" } as const;
  return (
    <>
      <Image
        src={`/art/${name}.webp`}
        alt=""
        fill
        unoptimized
        className={`poster poster-light ${fit}`}
        {...(priority && !inverted ? first : {})}
      />
      <Image src={`/art/${name}-dark.webp`} alt="" fill unoptimized className={`poster poster-dark ${fit}`} {...(priority && inverted ? first : {})} />
    </>
  );
}
