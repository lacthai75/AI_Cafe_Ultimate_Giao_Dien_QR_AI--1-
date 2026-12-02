import { useId } from "react";
import type { Product } from "@/lib/types";

type ArtworkStyle = {
  background: string;
  accent: string;
  drink: string;
  top: string;
  iced: boolean;
  pearls?: boolean;
  garnish?: string;
};

function getArtworkStyle(product: Product): ArtworkStyle {
  const name = product.name.toLocaleLowerCase("vi");
  if (name.includes("matcha")) return { background: "#e5efdc", accent: "#9bb77d", drink: "#78934d", top: "#bad39a", iced: true, pearls: name.includes("trân châu") };
  if (name.includes("mocha") || name.includes("cacao")) return { background: "#eee2d8", accent: "#bd9675", drink: "#68412d", top: "#9f6b49", iced: true };
  if (name.includes("caramel")) return { background: "#f4e6d7", accent: "#d0a16c", drink: "#b57a43", top: "#e1b77f", iced: true };
  if (name.includes("vải")) return { background: "#f0e5e9", accent: "#c89eae", drink: "#c88b9c", top: "#e8c1bc", iced: true, garnish: "#dcadbb" };
  if (name.includes("chanh") || name.includes("dâu")) return { background: "#f7edd9", accent: "#d7b86f", drink: "#c99444", top: "#e6c87e", iced: true, garnish: name.includes("dâu") ? "#db7773" : "#b9c86c" };
  if (name.includes("đào")) return { background: "#f8e6d9", accent: "#e5a56e", drink: "#d68b48", top: "#f2c487", iced: true, garnish: "#ec9d78" };
  if (name.includes("trà sữa")) return { background: "#f2e7dc", accent: "#cda986", drink: "#b7835b", top: "#d6b38d", iced: true, pearls: true };
  if (name.includes("sữa tươi trân châu")) return { background: "#f2e7dc", accent: "#cda986", drink: "#b7835b", top: "#d6b38d", iced: true, pearls: true };
  if (name.includes("trà đen")) return { background: "#ebe3d8", accent: "#b8a188", drink: "#80533a", top: "#b17b53", iced: true };
  if (name.includes("nước suối")) return { background: "#e2f0f3", accent: "#91c4d2", drink: "#8dc9db", top: "#b8e3e9", iced: true };
  if (name.includes("sinh tố bơ")) return { background: "#e8eedb", accent: "#b0bd79", drink: "#91a653", top: "#c3d08b", iced: false };
  if (name.includes("americano") || name.includes("cà phê đen")) return { background: "#ece3d9", accent: "#bc9a78", drink: "#513122", top: "#70442d", iced: true };
  if (name.includes("espresso")) return { background: "#ece3d9", accent: "#bc9a78", drink: "#513122", top: "#70442d", iced: false };
  return { background: "#f1e7de", accent: "#c69b76", drink: "#a66b43", top: "#d1a37c", iced: false };
}

export function ProductArtwork({ product }: { product: Product }) {
  const id = useId().replace(/:/g, "");
  const isDessert = product.category.toLocaleLowerCase("vi").includes("bánh");
  const style = getArtworkStyle(product);

  if (isDessert) {
    return <span className="product-artwork product-artwork-food" aria-hidden="true"><span>{product.emoji}</span></span>;
  }

  return (
    <span className="product-artwork" aria-hidden="true">
      <svg viewBox="0 0 260 150" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`${id}-background`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={style.background} />
            <stop offset="1" stopColor="#fffaf4" />
          </linearGradient>
          <linearGradient id={`${id}-drink`} x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0" stopColor={style.top} />
            <stop offset="1" stopColor={style.drink} />
          </linearGradient>
          <clipPath id={`${id}-cup`}>
            <path d="M84 37h92l-9 83q-1 12-13 12h-48q-12 0-13-12z" />
          </clipPath>
        </defs>
        <rect width="260" height="150" rx="14" fill={`url(#${id}-background)`} />
        <circle cx="206" cy="33" r="44" fill={style.accent} opacity=".16" />
        <circle cx="48" cy="125" r="36" fill="#fff" opacity=".27" />
        <ellipse cx="130" cy="136" rx="58" ry="7" fill="#654b3920" />
        {style.iced && <path d="M148 42 160 12h8l-11 38" fill="#f7f3ed" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />}
        <g clipPath={`url(#${id}-cup)`}>
          <rect x="83" y="58" width="95" height="82" fill={`url(#${id}-drink)`} />
          <ellipse cx="130" cy="58" rx="48" ry="9" fill={style.top} />
          {style.iced && <>
            <path d="m101 69 17-3 9 15-17 4zM139 82l15-3 8 15-17 4zM116 101l15-4 9 14-17 5z" fill="#f8ffff" opacity=".68" stroke="#fff" strokeWidth="2" />
          </>}
          {style.pearls && <>
            <circle cx="106" cy="119" r="5" fill="#493127" /><circle cx="121" cy="125" r="5" fill="#493127" />
            <circle cx="139" cy="119" r="5" fill="#493127" /><circle cx="155" cy="125" r="5" fill="#493127" />
          </>}
          {!style.iced && <path d="M93 57q12-12 24 0t24 0 24 0" fill="none" stroke="#f8e8d5" strokeWidth="5" strokeLinecap="round" />}
        </g>
        <path d="M84 37h92l-9 83q-1 12-13 12h-48q-12 0-13-12z" fill="#fff" fillOpacity=".08" stroke="#fff" strokeWidth="4" />
        <path d="m97 47 7 70" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".56" />
        <path d="M86 39h88" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        {style.garnish && <g transform="translate(201 81)"><circle r="20" fill={style.garnish} /><circle r="14" fill="#ffe1ad" /><path d="M0-12v24M-12 0h24M-8-8l16 16M8-8-8 8" stroke="#fff4d8" strokeWidth="2" /></g>}
      </svg>
    </span>
  );
}
