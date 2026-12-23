"use client";

import Link from "next/link";
import { Check, Copy, Download, Lock, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  canUndo,
  push,
  replace,
  startHistory,
  undo,
  type History,
} from "@/lib/cv/content";
import { buttonClasses } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  pageCountAction,
  saveContentAction,
  saveLookAction,
  type SaveLookResult,
} from "@/lib/cv/builder-actions";
import type { CvProfile } from "@/lib/cv/schema";
import { cvPlainText } from "@/lib/cv/templates/layout";
import { layoutInput, lookParam, type CvLook } from "@/lib/cv/templates/input";
import {
  FILTERS,
  getTemplate,
  templateOrder,
  type FilterId,
} from "@/lib/cv/templates/manifest";
import { orderSections, type CvSection } from "@/lib/cv/templates/sections";
import {
  FONT_PAIR_IDS,
  FONT_PAIRS,
  FORMATS,
  PALETTE,
  parseStyle,
  readableColor,
  SIZES,
  SPACINGS,
  type CvStyle,
  type ResolvedStyle,
} from "@/lib/cv/templates/style";
import { cn } from "@/lib/ui/cn";
import { CvSheet, sheetWidthPx } from "../CvSheet";
import { CV_FONT_CLASSES, CV_FONT_CSS } from "../cv-fonts";
import { FitSheet } from "../FitSheet";
import { ContentPanel, type Change } from "./ContentPanel";
import { RewritePanel } from "./RewritePanel";
import { PhotoCropper } from "./PhotoCropper";
import { BUILDER_TABS, TAB_LABELS, type BuilderTab } from "./tabs";

export type CatalogItem = { slug: string; name: string; locked: boolean };

type Look = {
  template: string;
  style: CvStyle;
  sectionOrder: CvSection[] | null;
  hiddenSections: CvSection[];
};

type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * CV builder (MODULES §M3). The content stays the same; the user picks a template,
 * a style and which sections show, and sees the result live. Every change is saved
 * automatically (except for templates of the Pass).
 */
export function CvBuilder({
  initialTab,
  profile: initialProfile,
  initialLook,
  catalog,
  photoUrl: initialPhotoUrl,
  error,
}: {
  initialTab: BuilderTab;
  profile: CvProfile;
  initialLook: CvLook;
  catalog: CatalogItem[];
  photoUrl: string | null;
  error: string | null;
}) {
  const toast = useToast();
  const [tab, setTab] = useState<BuilderTab>(initialTab);
  // Content and look share one history, so « Annuler » undoes any last change.
  const [history, setHistory] = useState<
    History<{ profile: CvProfile; look: Look }>
  >(() =>
    startHistory({
      profile: initialProfile,
      look: {
        template: getTemplate(initialLook.template).slug,
        style: parseStyle(initialLook.style),
        sectionOrder: (initialLook.sectionOrder as CvSection[] | null) ?? null,
        hiddenSections:
          (initialLook.hiddenSections as CvSection[] | null) ?? [],
      },
    }),
  );
  const { profile, look } = history.present;
  const [photoUrl, setPhotoUrl] = useState(initialPhotoUrl);
  const [cropping, setCropping] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [pages, setPages] = useState<{
    count: number;
    style: ResolvedStyle;
  } | null>(null);
  const [, startTransition] = useTransition();

  const entry = catalog.find((t) => t.slug === look.template);
  const locked = entry?.locked ?? false;
  const template = getTemplate(look.template);

  const input = useMemo(() => {
    const base = layoutInput(profile, look, photoUrl);
    // « Tenir sur une page »: show the tightened style the PDF will use.
    return pages && look.style.onePage
      ? {
          ...base,
          style: {
            ...base.style,
            size: pages.style.size,
            spacing: pages.style.spacing,
          },
        }
      : base;
  }, [profile, look, photoUrl, pages]);

  // Auto-save (debounced) and page count after each change.
  const dirty = useRef(false);
  const contentDirty = useRef(false);
  const lastSession = useRef<string | null>(null);
  const record = (
    next: { profile: CvProfile; look: Look },
    session?: string,
  ) => {
    setHistory((h) =>
      session && session === lastSession.current
        ? replace(h, next)
        : push(h, next),
    );
    lastSession.current = session ?? null;
    setSaveState("saving");
  };
  const change = (fn: (l: Look) => Look, session?: string) => {
    dirty.current = true;
    record({ profile, look: fn(look) }, session);
  };
  const changeContent: Change = (next, session) => {
    contentDirty.current = true;
    record({ look, profile: next }, session);
  };
  const undoLast = () => {
    dirty.current = true;
    contentDirty.current = true;
    lastSession.current = null;
    setSaveState("saving");
    setHistory(undo);
    toast("Dernière modification annulée");
  };

  // Page count of what is shown (look and content).
  useEffect(() => {
    const param = decodeURIComponent(lookParam(look));
    const content = JSON.stringify(profile);
    const timer = window.setTimeout(() => {
      startTransition(async () => {
        const counted = await pageCountAction(param, content);
        if (counted) setPages({ count: counted.pages, style: counted.style });
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [look, profile]);

  // Content saved field by field (debounced while typing).
  useEffect(() => {
    if (!contentDirty.current) return;
    const content = JSON.stringify(profile);
    const timer = window.setTimeout(() => {
      startTransition(async () => {
        const result = await saveContentAction(content);
        if (result.status === "saved") setSaveState("saved");
        else {
          setSaveState("error");
          toast(result.message, "error");
        }
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [profile, toast]);

  useEffect(() => {
    const param = decodeURIComponent(lookParam(look));
    const timer = window.setTimeout(() => {
      if (!dirty.current) return;
      if (locked) {
        setSaveState("idle");
        return;
      }
      startTransition(async () => {
        const result: SaveLookResult = await saveLookAction(param);
        if (result.status === "saved") setSaveState("saved");
        else if (result.status === "locked") setSaveState("idle");
        else {
          setSaveState("error");
          toast(result.message, "error");
        }
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [look, locked, toast]);

  const goTo = (next: BuilderTab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("onglet", next);
    url.searchParams.delete("erreur");
    window.history.replaceState(window.history.state, "", url);
  };

  const setStyle = (patch: Partial<CvStyle>, session?: string) =>
    change((l) => ({ ...l, style: { ...l.style, ...patch } }), session);

  const chooseTemplate = (slug: string) =>
    change((l) => {
      // Colour and fonts follow the new template; size, spacing and format are kept.
      const { color: _c, font: _f, ...rest } = l.style;
      void _c;
      void _f;
      return { ...l, template: slug, style: rest };
    });

  const order = orderSections(templateOrder(template), look.sectionOrder);
  const visible = orderSections(
    templateOrder(template),
    look.sectionOrder,
    look.hiddenSections,
  );

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(cvPlainText(profile, visible));
      toast("Texte du CV copié");
    } catch {
      toast("Copie impossible sur ce navigateur.", "error");
    }
  };

  const preview = (
    <FitSheet
      pageWidthPx={sheetWidthPx(input)}
      className="overflow-hidden rounded-[18px] border border-line bg-white"
    >
      <CvSheet input={input} />
    </FitSheet>
  );

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 pb-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-4">
        {error ? (
          <p
            role="alert"
            className="rounded-[14px] bg-danger-50 px-4 py-3 text-[#b3262b]"
          >
            {error}
          </p>
        ) : null}

        <div
          role="tablist"
          aria-label="Étapes du créateur de CV"
          className="sticky top-[calc(env(safe-area-inset-top)+3.5rem)] z-10 -mx-4 grid grid-cols-4 gap-1 border-b border-line bg-bg px-2 py-2 lg:mx-0 lg:rounded-full lg:border lg:bg-white lg:px-1 lg:py-1"
        >
          {BUILDER_TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              onClick={() => goTo(id)}
              className={cn(
                "min-h-11 rounded-full px-1 font-semibold transition-colors",
                tab === id ? "bg-navy text-white" : "text-navy hover:bg-white",
              )}
            >
              <span aria-hidden="true" className="mr-1 text-mint-600">
                {BUILDER_TABS.indexOf(id) + 1}
              </span>
              {TAB_LABELS[id]}
            </button>
          ))}
        </div>

        <div className="flex min-h-11 items-center justify-between gap-2">
          <SaveStatus state={saveState} locked={locked} />
          {canUndo(history) ? (
            <button
              type="button"
              onClick={undoLast}
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 font-semibold text-navy"
            >
              <Undo2 aria-hidden="true" size={18} />
              Annuler
            </button>
          ) : null}
        </div>

        <section
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          className="flex flex-col gap-4"
        >
          {tab === "modele" ? (
            <TemplateGallery
              profile={profile}
              catalog={catalog}
              current={look.template}
              onChoose={chooseTemplate}
            />
          ) : null}
          {tab === "style" ? (
            <>
              <div className="lg:hidden">
                <div className="max-h-72 overflow-hidden rounded-[18px]">
                  {preview}
                </div>
              </div>
              <StylePanel
                style={look.style}
                templateDefault={template.defaultStyle}
                photoAllowed={template.photo}
                hasPhoto={!!photoUrl}
                onAddPhoto={() => setCropping(true)}
                onChange={setStyle}
                pages={pages?.count ?? null}
              />
            </>
          ) : null}
          {tab === "contenu" ? (
            <RewritePanel
              profile={profile}
              onApply={(next) => {
                changeContent(next);
                toast("CV mis à jour. « Annuler » revient en arrière.");
              }}
            />
          ) : null}
          {tab === "contenu" ? (
            <ContentPanel
              profile={profile}
              change={changeContent}
              order={order}
              hidden={look.hiddenSections}
              onOrder={(next) => change((l) => ({ ...l, sectionOrder: next }))}
              onHidden={(next) =>
                change((l) => ({ ...l, hiddenSections: next }))
              }
              onRemoved={(what) =>
                toast(
                  `« ${what} » supprimé. Touche « Annuler » pour le récupérer.`,
                )
              }
              onPhoto={() => setCropping(true)}
              photoUrl={photoUrl}
            />
          ) : null}
          {tab === "apercu" ? (
            <div className="flex flex-col gap-3 lg:hidden">
              <PageInfo
                pages={pages?.count ?? null}
                onePage={!!look.style.onePage}
              />
              {preview}
            </div>
          ) : null}
        </section>
        {BUILDER_TABS[BUILDER_TABS.indexOf(tab) + 1] ? (
          <button
            type="button"
            onClick={() => {
              goTo(BUILDER_TABS[BUILDER_TABS.indexOf(tab) + 1]!);
              window.scrollTo({ top: 0 });
            }}
            className={buttonClasses("primary", "md", "w-full")}
          >
            Étape suivante :{" "}
            {TAB_LABELS[BUILDER_TABS[BUILDER_TABS.indexOf(tab) + 1]!]}
          </button>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          {/* Sends what is shown (content and look): the PDF matches the preview even
              before the last save. */}
          <form
            method="post"
            action="/api/cv/pdf?depuis=editeur"
            className="w-full sm:flex-1"
          >
            <input type="hidden" name="look" value={JSON.stringify(look)} />
            <input
              type="hidden"
              name="content"
              value={JSON.stringify(profile)}
            />
            <button
              type="submit"
              className={buttonClasses("primary", "md", "w-full")}
            >
              <Download aria-hidden="true" size={20} />
              Télécharger en PDF
            </button>
          </form>
          <button
            type="button"
            onClick={copyText}
            className={buttonClasses("secondary", "md", "w-full sm:flex-1")}
          >
            <Copy aria-hidden="true" size={20} />
            Copier en texte
          </button>
        </div>
        {locked ? (
          <p className="text-sm text-muted">
            Le PDF utilisera le modèle Clair tant que tu n’as pas de Pass.
          </p>
        ) : null}
        <PhotoCropper
          open={cropping}
          onClose={() => setCropping(false)}
          onSaved={(url) => {
            setPhotoUrl(url);
            if (template.photo) setStyle({ photo: true });
            toast("Photo enregistrée");
          }}
        />
      </div>

      <aside
        aria-label="Aperçu en direct"
        className="hidden lg:sticky lg:top-20 lg:flex lg:flex-col lg:gap-3"
      >
        <PageInfo pages={pages?.count ?? null} onePage={!!look.style.onePage} />
        {preview}
      </aside>
    </div>
  );
}

function SaveStatus({ state, locked }: { state: SaveState; locked: boolean }) {
  if (locked)
    return (
      <p
        role="status"
        className="flex flex-wrap items-center gap-2 rounded-[14px] border border-warn bg-warn-50 px-4 py-3 text-navy"
      >
        <Lock aria-hidden="true" size={18} />
        Aperçu seulement : ce modèle fait partie du Pass.
        <Link
          href="/profil/abonnement?depuis=%2Fcv%2Fediter#choisir"
          className="font-semibold text-blue underline"
        >
          Voir les Pass
        </Link>
      </p>
    );
  const text =
    state === "saving"
      ? "Enregistrement…"
      : state === "saved"
        ? "Enregistré"
        : state === "error"
          ? "Pas enregistré. Vérifie ta connexion."
          : "";
  return (
    <p role="status" aria-live="polite" className="min-h-6 text-sm text-muted">
      {state === "saved" ? (
        <Check
          aria-hidden="true"
          size={16}
          className="mr-1 inline text-mint-600"
        />
      ) : null}
      {text}
    </p>
  );
}

function PageInfo({
  pages,
  onePage,
}: {
  pages: number | null;
  onePage: boolean;
}) {
  if (pages === null)
    return <p className="min-h-6 text-sm text-muted">Calcul des pages…</p>;
  if (pages <= 1)
    return (
      <p className="min-h-6 text-sm font-semibold text-mint-700">
        <Check aria-hidden="true" size={16} className="mr-1 inline" />
        Ton CV tient sur une page.
      </p>
    );
  return (
    <p className="min-h-6 text-sm text-navy">
      Ton CV fait {pages} pages.{" "}
      {onePage
        ? "Même resserré, il dépasse : raccourcis une expérience ou masque une section."
        : "Active « Tenir sur une page » dans Style pour le resserrer."}
    </p>
  );
}

// --- Modèle ----------------------------------------------------------------------------

function TemplateGallery({
  profile,
  catalog,
  current,
  onChoose,
}: {
  profile: CvProfile;
  catalog: CatalogItem[];
  current: string;
  onChoose: (slug: string) => void;
}) {
  const [filters, setFilters] = useState<FilterId[]>([]);
  const shown = catalog.filter((item) =>
    filters.every((f) => FILTERS[f].test(getTemplate(item.slug))),
  );
  return (
    <>
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filtrer les modèles"
      >
        {(Object.keys(FILTERS) as FilterId[]).map((id) => {
          const on = filters.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() =>
                setFilters((f) => (on ? f.filter((x) => x !== id) : [...f, id]))
              }
              className={cn(
                "min-h-11 rounded-full border px-4 text-sm font-semibold",
                on
                  ? "border-navy bg-navy text-white"
                  : "border-line bg-white text-navy",
              )}
            >
              {FILTERS[id].label}
            </button>
          );
        })}
      </div>
      {shown.length === 0 ? (
        <p className="rounded-card bg-white p-4 text-muted">
          Aucun modèle ne correspond à ces filtres.{" "}
          <button
            type="button"
            className="font-semibold text-blue underline"
            onClick={() => setFilters([])}
          >
            Tout afficher
          </button>
        </p>
      ) : null}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shown.map((item) => {
          const def = getTemplate(item.slug);
          const selected = item.slug === current;
          const input = layoutInput(profile, { template: item.slug });
          return (
            <li key={item.slug}>
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`${item.name}${item.locked ? ", réservé au Pass" : ""}. ${def.hint}`}
                onClick={() => onChoose(item.slug)}
                className={cn(
                  "flex w-full flex-col gap-2 rounded-card border-2 bg-white p-2 text-left transition-transform active:scale-[0.97]",
                  selected ? "border-mint-600" : "border-line",
                )}
              >
                <span className="relative block aspect-[210/297] overflow-hidden rounded-[10px] border border-line">
                  <FitSheet pageWidthPx={sheetWidthPx(input)} initialZoom={0.2}>
                    <CvSheet input={input} label="" />
                  </FitSheet>
                  {item.locked ? (
                    <span className="absolute top-1.5 right-1.5 flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 text-xs font-bold text-white">
                      <Lock aria-hidden="true" size={12} />
                      Pass
                    </span>
                  ) : null}
                  {selected ? (
                    <span className="absolute top-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-mint-600 text-white">
                      <Check aria-hidden="true" size={14} />
                    </span>
                  ) : null}
                </span>
                <span className="flex items-center justify-between gap-1 px-1">
                  <span className="font-semibold text-navy">{item.name}</span>
                  <span className="text-xs font-bold text-mint-700">
                    ATS {def.ats}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// --- Style -----------------------------------------------------------------------------

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-semibold text-navy">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(options) as T[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={cn(
              "min-h-11 rounded-full border px-4 font-semibold",
              value === id
                ? "border-navy bg-navy text-white"
                : "border-line bg-white text-navy",
            )}
          >
            {options[id]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function StylePanel({
  style,
  templateDefault,
  photoAllowed,
  hasPhoto,
  onAddPhoto,
  onChange,
  pages,
}: {
  style: CvStyle;
  templateDefault: CvStyle;
  photoAllowed: boolean;
  hasPhoto: boolean;
  onAddPhoto: () => void;
  onChange: (patch: Partial<CvStyle>, session?: string) => void;
  pages: number | null;
}) {
  const color = style.color ?? templateDefault.color ?? "#2563EB";
  const font = style.font ?? templateDefault.font ?? "marque";
  const darkened = readableColor(color) !== color.toUpperCase();
  return (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-card bg-white p-4",
        CV_FONT_CLASSES,
      )}
    >
      <fieldset>
        <legend className="mb-2 font-semibold text-navy">Couleur</legend>
        <div className="flex flex-wrap items-center gap-2">
          {PALETTE.map((p) => (
            <button
              key={p.hex}
              type="button"
              aria-pressed={color.toUpperCase() === p.hex}
              aria-label={p.label}
              onClick={() => onChange({ color: p.hex })}
              className={cn(
                "grid size-11 place-items-center rounded-full border-2",
                color.toUpperCase() === p.hex
                  ? "border-navy"
                  : "border-transparent",
              )}
            >
              <span
                className="size-8 rounded-full"
                style={{ backgroundColor: p.hex }}
              />
            </button>
          ))}
          <label className="flex min-h-11 items-center gap-2 rounded-full border border-line px-3 text-sm font-semibold text-navy">
            Autre
            <input
              type="color"
              value={color}
              onChange={(e) =>
                onChange({ color: e.target.value.toUpperCase() }, "color")
              }
              className="size-7 cursor-pointer rounded-full border-0 bg-transparent p-0"
            />
          </label>
        </div>
        {darkened ? (
          <p className="mt-2 text-sm text-muted">
            Couleur assombrie pour que le texte reste lisible.
          </p>
        ) : null}
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-semibold text-navy">Police</legend>
        <div className="grid grid-cols-2 gap-2">
          {FONT_PAIR_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={font === id}
              onClick={() => onChange({ font: id })}
              className={cn(
                "min-h-11 rounded-[14px] border px-3 py-2 text-left text-navy",
                font === id ? "border-navy ring-2 ring-navy" : "border-line",
              )}
            >
              <span
                className="block text-lg font-bold"
                style={{ fontFamily: CV_FONT_CSS[FONT_PAIRS[id].heading] }}
              >
                Aa
              </span>
              <span
                className="block text-sm"
                style={{ fontFamily: CV_FONT_CSS[FONT_PAIRS[id].body] }}
              >
                {FONT_PAIRS[id].label}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <Segmented
        label="Taille du texte"
        value={style.size ?? templateDefault.size ?? "m"}
        options={SIZES}
        onChange={(size) => onChange({ size })}
      />
      <Segmented
        label="Espacement"
        value={style.spacing ?? templateDefault.spacing ?? "normal"}
        options={SPACINGS}
        onChange={(spacing) => onChange({ spacing })}
      />
      <Segmented
        label="Format de page"
        value={style.format ?? "A4"}
        options={FORMATS}
        onChange={(format) => onChange({ format })}
      />

      <label className="flex min-h-11 items-center justify-between gap-3">
        <span>
          <span className="block font-semibold text-navy">
            Tenir sur une page
          </span>
          <span className="block text-sm text-muted">
            {pages && pages > 1
              ? `Ton CV fait ${pages} pages : on resserre l’espacement puis le texte.`
              : "On resserre l’espacement puis le texte si besoin."}
          </span>
        </span>
        <input
          type="checkbox"
          checked={!!style.onePage}
          onChange={(e) => onChange({ onePage: e.target.checked })}
          className="size-6 accent-[#081D35]"
        />
      </label>

      <fieldset>
        <legend className="mb-2 font-semibold text-navy">Photo</legend>
        {!photoAllowed ? (
          <p className="text-sm text-muted">
            Ce modèle n’affiche pas de photo. Filtre « Avec photo » dans Modèle
            pour en choisir un.
          </p>
        ) : !hasPhoto ? (
          <p className="text-sm text-muted">
            Aucune photo dans ton profil.{" "}
            <button
              type="button"
              onClick={onAddPhoto}
              className="min-h-11 font-semibold text-blue underline"
            >
              Ajouter une photo
            </button>
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <label className="flex min-h-11 items-center justify-between gap-3">
              <span className="font-semibold text-navy">Afficher ma photo</span>
              <input
                type="checkbox"
                checked={!!style.photo}
                onChange={(e) => onChange({ photo: e.target.checked })}
                className="size-6 accent-[#081D35]"
              />
            </label>
            {style.photo ? (
              <Segmented
                label="Forme"
                value={style.photoShape ?? "rond"}
                options={{ rond: "Ronde", carre: "Carrée" }}
                onChange={(photoShape) => onChange({ photoShape })}
              />
            ) : null}
          </div>
        )}
      </fieldset>
    </div>
  );
}
