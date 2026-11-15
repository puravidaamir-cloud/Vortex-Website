import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowRight, Download, PackageCheck, Plus, ShoppingCart } from "lucide-react";
import {
  CVJointLineArt,
  IATFBadge,
  Logo,
  LogoMark,
  PartIcon,
  PartIconGrid,
  PART_ICON_LABELS,
  PART_ICON_ORDER,
  PatternBg,
  VortexAccent,
  VWatermark,
} from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

// Contrast ratios were computed against WCAG 2.x relative luminance for the pairs shown.
const COLORS = [
  { name: "navy", token: "--color-navy", hex: "#0B2545", cls: "bg-navy", fg: "text-white", note: "Primary dark · white text 15.2:1" },
  { name: "navy-900", token: "--color-navy-900", hex: "#061529", cls: "bg-navy-900", fg: "text-white", note: "Footer / deepest panels" },
  { name: "navy-700", token: "--color-navy-700", hex: "#0F2F57", cls: "bg-navy-700", fg: "text-white", note: "Hover on navy, raised panels" },
  { name: "brand-red", token: "--color-brand-red", hex: "#D32F2F", cls: "bg-brand-red", fg: "text-white", note: "CTAs only · white text 4.98:1" },
  { name: "brand-red-600", token: "--color-brand-red-600", hex: "#B71C1C", cls: "bg-brand-red-600", fg: "text-white", note: "CTA hover / destructive" },
  { name: "brand-blue", token: "--color-brand-blue", hex: "#1565C0", cls: "bg-brand-blue", fg: "text-white", note: "Links, focus ring · 5.75:1 on white" },
  { name: "brand-blue-600", token: "--color-brand-blue-600", hex: "#0D47A1", cls: "bg-brand-blue-600", fg: "text-white", note: "Link hover" },
  { name: "steel", token: "--color-steel", hex: "#8A99A8", cls: "bg-steel", fg: "text-navy", note: "Decorative / text on navy only (5.4:1)" },
  { name: "steel-200", token: "--color-steel-200", hex: "#D7DEE5", cls: "bg-steel-200", fg: "text-navy", note: "Borders, dividers" },
  { name: "paper", token: "--color-paper", hex: "#F7F9FB", cls: "bg-paper", fg: "text-navy", note: "Alternate light sections" },
  { name: "watermark", token: "--color-watermark", hex: "#BEB7B6", cls: "bg-watermark", fg: "text-navy", note: "Packaging V watermark (decorative)" },
] as const;

const PACK_COPY = [
  { lang: "EN", text: "Constant-velocity joints" },
  { lang: "FR", text: "Joint homocinétique" },
  { lang: "DE", text: "Gleichlaufgelenk" },
  { lang: "ES", text: "Junta de velocidad constante" },
] as const;

function Section({ id, title, kicker, children }: { id: string; title: string; kicker: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 py-12">
      <p className="eyebrow">{kicker}</p>
      <h2 id={`${id}-title`} className="mt-1 font-display text-3xl font-semibold text-navy">
        {title}
      </h2>
      <VortexAccent size={6} className="mt-3 mb-8 max-w-24" />
      {children}
    </section>
  );
}

const NAV = [
  ["logo", "Logo"],
  ["color", "Colour"],
  ["type", "Typography"],
  ["motifs", "Motifs"],
  ["buttons", "Buttons"],
  ["badges", "Badges"],
  ["cards", "Cards"],
  ["forms", "Forms"],
  ["panel", "Packaging panel"],
] as const;

export default function DesignSystemPage() {
  // Dev-only reference page: hidden from production builds.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="flex-1 bg-white">
      <header className="surface-navy relative overflow-hidden">
        <PatternBg tone="white" opacity={0.05} />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 lg:px-8">
          <Logo tone="inverse" className="h-14 self-start" />
          <div>
            <h1 className="font-display text-4xl font-semibold sm:text-5xl">Design system</h1>
            <p className="mt-2 max-w-2xl text-steel-200">
              Tokens and brand components derived from the Vortex packaging artwork. Development reference only — this
              route returns 404 in production.
            </p>
          </div>
        </div>
        <VortexAccent size={10} />
      </header>

      <nav aria-label="Design system sections" className="sticky top-0 z-10 border-b border-border bg-white/95 backdrop-blur">
        <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
          {NAV.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="block rounded-sm px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground hover:bg-accent hover:text-navy"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <main className="mx-auto max-w-7xl divide-y divide-border px-4 sm:px-6 lg:px-8">
        <Section id="logo" kicker="01 · Identity" title="Logo">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex min-h-48 items-center justify-center rounded-md border border-border p-8">
              <Logo className="h-20" />
            </div>
            <div className="surface-navy flex min-h-48 items-center justify-center rounded-md p-8">
              <Logo tone="inverse" className="h-20" />
            </div>
            <div className="flex flex-wrap items-end gap-8 rounded-md border border-border p-6 sm:p-8">
              <Logo className="h-6" />
              <Logo className="h-10" />
              <Logo bands={false} className="h-10" title="Vortex (no bands)" />
            </div>
            <div className="flex flex-wrap items-end gap-8 rounded-md border border-border p-6 sm:p-8">
              <LogoMark className="h-8" />
              <LogoMark className="h-14" />
              <div className="surface-navy rounded-md p-3">
                <LogoMark className="h-10 text-white" />
              </div>
            </div>
          </div>
          <p className="mt-4 max-w-3xl text-sm text-muted-foreground">
            Paths are extracted 1:1 from <code>VORTEX LOGO FINAL.pdf</code>. Minimum width 96&nbsp;px; keep clear space
            equal to the height of the “o”. Static files: <code>/brand/logo.svg</code>, <code>/brand/logo-white.svg</code>,{" "}
            <code>/brand/logo-mark.svg</code>.
          </p>
        </Section>

        <Section id="color" kicker="02 · Tokens" title="Colour">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {COLORS.map((c) => (
              <li key={c.name} className="overflow-hidden rounded-md border border-border">
                <div className={`${c.cls} ${c.fg} flex h-24 items-end p-3 font-display text-lg font-semibold`}>
                  {c.name}
                </div>
                <div className="space-y-0.5 p-3 text-sm">
                  <p className="font-mono text-navy">{c.hex}</p>
                  <p className="font-mono text-xs text-muted-foreground">{c.token}</p>
                  <p className="text-xs text-muted-foreground">{c.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="type" kicker="03 · Type" title="Typography">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-4">
              <p className="eyebrow">Display · Barlow Condensed</p>
              <p className="font-display text-6xl leading-none font-semibold text-navy">Drivetrain</p>
              <p className="font-display text-5xl leading-tight font-semibold text-navy">H1 · CV Joints</p>
              <p className="font-display text-4xl font-semibold text-navy">H2 · Drive Shafts</p>
              <p className="font-display text-3xl font-semibold text-navy">H3 · Tripods</p>
              <p className="font-display text-2xl font-medium text-navy">H4 · Part VX-CV-1042</p>
            </div>
            <div className="space-y-4">
              <p className="eyebrow">Body · Inter</p>
              <p className="text-lg text-navy">
                Lead — IATF 16949 certified constant-velocity joints, built to OE dimensions and supplied to wholesale
                buyers across Europe.
              </p>
              <p className="text-base text-foreground">
                Body — This product must be properly installed to prolong expected performance. Store in a clean and dry
                area.
              </p>
              <p className="text-sm text-muted-foreground">Small / muted — Prices exclude VAT. Minimum order 10 units.</p>
              <p className="font-mono text-sm text-navy">Mono · SKU VX-CV-1042 · OEM 39100-AX600</p>
              <Separator />
              <dl className="grid grid-cols-[3rem_1fr] gap-x-4 gap-y-1.5 text-sm">
                {PACK_COPY.map((p) => (
                  <div key={p.lang} className="contents">
                    <dt className="font-display font-semibold tracking-wider text-brand-blue">{p.lang}</dt>
                    <dd lang={p.lang.toLowerCase()} className="text-foreground">
                      {p.text}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Section>

        <Section id="motifs" kicker="04 · Motifs" title="Accents, line art & badges">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-5 rounded-md border border-border p-6">
              <p className="eyebrow">VortexAccent — sizes 6 / 12 / 20 and flipped</p>
              <VortexAccent size={6} className="max-w-xs" />
              <VortexAccent size={12} />
              <VortexAccent size={20} />
              <VortexAccent size={12} flip className="ml-auto max-w-sm" />
            </div>
            <div className="relative min-h-64 overflow-hidden rounded-md border border-border p-6">
              <VWatermark className="absolute top-0 left-0 w-44" />
              <p className="eyebrow relative ml-40">VWatermark — cropped top-left, as on every white panel</p>
            </div>
            <div className="relative min-h-56 overflow-hidden rounded-md border border-border bg-paper p-6">
              <PatternBg opacity={0.12} />
              <p className="eyebrow relative">PatternBg — light (poly-bag print)</p>
            </div>
            <div className="surface-navy relative min-h-56 overflow-hidden rounded-md p-6">
              <PatternBg tone="white" opacity={0.07} />
              <p className="eyebrow relative">PatternBg — on navy</p>
            </div>
            <div className="surface-navy flex flex-wrap items-center justify-around gap-6 rounded-md p-6">
              <IATFBadge className="size-36" />
              <IATFBadge className="size-24 text-white" />
              <div className="rounded-md bg-white p-3">
                <IATFBadge className="size-24 text-navy" />
              </div>
            </div>
            <div className="surface-navy rounded-md p-6">
              <p className="eyebrow mb-4">PartIcon — kit contents</p>
              <div className="flex flex-wrap gap-4">
                {PART_ICON_ORDER.map((n) => (
                  <PartIcon key={n} name={n} className="size-12" />
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-4">
                {PART_ICON_ORDER.map((n) => (
                  <PartIcon key={n} name={n} framed={false} className="size-8 text-steel" title={PART_ICON_LABELS[n]} />
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section id="buttons" kicker="05 · Actions" title="Buttons">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="cta">
                <ShoppingCart aria-hidden /> Add to order
              </Button>
              <Button>Browse catalog</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">
                <Download aria-hidden /> Invoice PDF
              </Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="link">Link style</Button>
              <Button variant="destructive">Cancel order</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button>Default</Button>
              <Button size="lg" variant="cta">
                Request a quote <ArrowRight aria-hidden />
              </Button>
              <Button size="icon" variant="outline" aria-label="Add item">
                <Plus aria-hidden />
              </Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="surface-navy flex flex-wrap items-center gap-3 rounded-md p-6">
              <Button variant="cta">Buyer login</Button>
              <Button variant="inverse">View catalog</Button>
              <Button variant="outline-inverse">Quality & IATF</Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Red (<code>cta</code>) is reserved for the single primary commercial action per view. Tab through the
              buttons to check focus rings on light and navy surfaces.
            </p>
          </div>
        </Section>

        <Section id="badges" kicker="06 · Status" title="Badges">
          <div className="flex flex-wrap items-center gap-3">
            <Badge>CV Joint</Badge>
            <Badge variant="secondary">Drive Shaft</Badge>
            <Badge variant="outline">Tripod</Badge>
            <Badge variant="certified">IATF 16949</Badge>
            <Badge variant="success">In stock</Badge>
            <Badge variant="warning">Low stock · 8</Badge>
            <Badge variant="destructive">Out of stock</Badge>
            <Badge variant="info">Shipped</Badge>
          </div>
        </Section>

        <Section id="cards" kicker="07 · Containers" title="Cards">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card className="overflow-hidden pt-0">
              <div className="surface-navy relative flex aspect-[4/3] items-end justify-end overflow-hidden">
                <VortexAccent size={8} className="absolute top-5 left-0 w-2/3" />
                <CVJointLineArt className="w-1/3" />
              </div>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Badge>CV Joint</Badge>
                  <Badge variant="certified">IATF 16949</Badge>
                </div>
                <CardTitle className="font-display text-xl">Outer CV Joint — 27/33 spline</CardTitle>
                <CardDescription className="font-mono">SKU VX-CV-1042 · sample data</CardDescription>
              </CardHeader>
              <CardContent className="flex items-baseline justify-between">
                <span className="font-display text-3xl font-semibold text-navy">€48.90</span>
                <Badge variant="success">In stock</Badge>
              </CardContent>
              <CardFooter>
                <Button variant="cta" className="w-full">
                  <ShoppingCart aria-hidden /> Add to order
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-display text-xl">Order #VX-2026-00042</CardTitle>
                <CardDescription>Placed 15 Nov 2026 · 3 lines · PO 7781</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant="info">Processing</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-semibold text-navy">€1,284.00</span>
                </div>
              </CardContent>
              <CardFooter className="gap-2">
                <Button variant="outline" size="sm">
                  <Download aria-hidden /> Invoice
                </Button>
                <Button variant="ghost" size="sm">
                  Reorder
                </Button>
              </CardFooter>
            </Card>

            <Card className="surface-navy border-navy-700">
              <CardHeader>
                <CardDescription className="eyebrow text-steel">Orders today</CardDescription>
                <CardTitle className="font-display text-5xl font-semibold">24</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-2 text-sm text-steel-200">
                <PackageCheck className="size-4" aria-hidden /> 6 awaiting fulfilment
              </CardContent>
              <CardFooter>
                <VortexAccent size={6} />
              </CardFooter>
            </Card>
          </div>
        </Section>

        <Section id="forms" kicker="08 · Input" title="Form elements">
          <form className="grid max-w-xl gap-4" action="#">
            <div className="grid gap-1.5">
              <Label htmlFor="ds-email">Email</Label>
              <Input id="ds-email" type="email" placeholder="buyer@company.com" autoComplete="email" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ds-sku">Part number</Label>
              <Input id="ds-sku" placeholder="VX-CV-…" className="font-mono" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ds-invalid">Invalid state</Label>
              <Input id="ds-invalid" aria-invalid defaultValue="not-an-email" aria-describedby="ds-invalid-msg" />
              <p id="ds-invalid-msg" className="text-sm text-destructive">
                Enter a valid email address.
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ds-disabled">Disabled</Label>
              <Input id="ds-disabled" disabled value="Read-only value" readOnly />
            </div>
          </form>
        </Section>

        <Section id="panel" kicker="09 · Composition" title="Packaging panel">
          <div className="overflow-hidden rounded-md border border-border">
            <div className="relative flex h-36 items-end justify-end overflow-hidden bg-white px-6 pb-4 sm:h-44">
              <VWatermark className="absolute top-0 left-0 w-32 sm:w-44" />
              <Logo className="relative h-12 sm:h-16" />
            </div>
            <VortexAccent size={14} />
            <div className="surface-navy relative grid min-h-80 grid-cols-1 overflow-hidden sm:grid-cols-[1fr_auto]">
              <div className="flex flex-col justify-center gap-6 p-6 sm:p-10">
                <ul className="space-y-1.5 text-lg tracking-wide">
                  {PACK_COPY.map((p) => (
                    <li key={p.lang} lang={p.lang.toLowerCase()}>
                      {p.text}
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-6">
                  <IATFBadge className="size-24" />
                  <PartIconGrid className="w-44 gap-2" />
                </div>
              </div>
              <CVJointLineArt className="hidden w-56 self-end sm:block" />
            </div>
          </div>
        </Section>
      </main>
    </div>
  );
}
