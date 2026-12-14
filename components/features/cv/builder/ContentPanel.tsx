"use client";

import {
  ArrowDown,
  ArrowUp,
  Camera,
  Eye,
  EyeOff,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/Button";
import {
  isListSection,
  isTagSection,
  LIST_KEYS,
  LIST_MAX,
  listOf,
  move,
  periodError,
  removeAt,
  replaceAt,
  setList,
  type ListSection,
  type TagSection,
} from "@/lib/cv/content";
import { formatPeriod } from "@/lib/cv/pdf/format";
import type {
  CvEducation,
  CvExperience,
  CvProfile,
  CvProject,
  CvVolunteering,
} from "@/lib/cv/schema";
import {
  hasContent,
  SECTION_LABELS,
  type CvSection,
} from "@/lib/cv/templates/sections";
import { cn } from "@/lib/ui/cn";
import {
  AreaField,
  BulletsField,
  CheckField,
  MonthField,
  TagsField,
  TextField,
} from "./fields";
import { Sheet } from "./Sheet";
import { Sortable } from "./Sortable";

/** How a change is recorded for « Annuler »: a new step, or merged into the open sheet's step. */
export type Change = (next: CvProfile, session?: string) => void;

type Editing =
  | { kind: "identity" }
  | { kind: "summary" }
  | { kind: "tags"; section: TagSection }
  | { kind: "custom" }
  | {
      kind: "item";
      section: Exclude<ListSection, TagSection>;
      index: number;
      isNew: boolean;
    };

const ITEM_LABEL: Record<Exclude<ListSection, TagSection>, string> = {
  experience: "une expérience",
  formation: "une formation",
  projets: "un projet",
  benevolat: "un engagement",
};

const EMPTY = {
  experience: (): CvExperience => ({
    title: "",
    company: null,
    city: null,
    start: null,
    end: null,
    current: false,
    bullets: [],
  }),
  formation: (): CvEducation => ({ degree: "", school: null, year: null }),
  projets: (): CvProject => ({ name: "", description: null, link: null }),
  benevolat: (): CvVolunteering => ({
    role: "",
    organization: null,
    start: null,
    end: null,
    description: null,
  }),
};

const TAG_HINTS: Record<
  TagSection,
  { placeholder: string; maxLength: number }
> = {
  competences: { placeholder: "Ex. Excel, gestion de stock", maxLength: 80 },
  langues: { placeholder: "Ex. Anglais (intermédiaire)", maxLength: 60 },
  certifications: { placeholder: "Ex. CACES 3", maxLength: 160 },
  permis: { placeholder: "Ex. Permis B", maxLength: 80 },
  interets: { placeholder: "Ex. Football", maxLength: 80 },
};

/** Title shown for an item in the list (and read by screen readers). */
function itemTitle(
  section: Exclude<ListSection, TagSection>,
  item: unknown,
): string {
  switch (section) {
    case "experience": {
      const e = item as CvExperience;
      return e.title || "Expérience sans titre";
    }
    case "formation":
      return (item as CvEducation).degree || "Formation sans titre";
    case "projets":
      return (item as CvProject).name || "Projet sans nom";
    case "benevolat":
      return (item as CvVolunteering).role || "Engagement sans titre";
  }
}

function itemSub(
  section: Exclude<ListSection, TagSection>,
  item: unknown,
): string {
  switch (section) {
    case "experience": {
      const e = item as CvExperience;
      return [e.company, formatPeriod(e)].filter(Boolean).join(" · ");
    }
    case "formation": {
      const e = item as CvEducation;
      return [e.school, e.year].filter(Boolean).join(" · ");
    }
    case "projets":
      return (item as CvProject).description ?? "";
    case "benevolat": {
      const v = item as CvVolunteering;
      return [
        v.organization,
        formatPeriod({ start: v.start, end: v.end, current: !v.end }),
      ]
        .filter(Boolean)
        .join(" · ");
    }
  }
}

/** An item is kept only once its main field is filled. */
function itemIsEmpty(section: Exclude<ListSection, TagSection>, item: unknown) {
  const main = {
    experience: (item as CvExperience).title,
    formation: (item as CvEducation).degree,
    projets: (item as CvProject).name,
    benevolat: (item as CvVolunteering).role,
  }[section];
  return !main?.trim();
}

export function ContentPanel({
  profile,
  change,
  order,
  hidden,
  onOrder,
  onHidden,
  onRemoved,
  onPhoto,
  photoUrl,
}: {
  profile: CvProfile;
  change: Change;
  order: CvSection[];
  hidden: CvSection[];
  onOrder: (next: CvSection[]) => void;
  onHidden: (next: CvSection[]) => void;
  onRemoved: (what: string) => void;
  onPhoto: () => void;
  photoUrl: string | null;
}) {
  const [editing, setEditing] = useState<Editing | null>(null);
  // One undo step per opened sheet.
  const [session, setSession] = useState(0);
  const open = (e: Editing) => {
    setSession((n) => n + 1);
    setEditing(e);
  };
  const key = `sheet-${session}`;
  const edit = (next: CvProfile) => change(next, key);

  const close = () => {
    // A new item left empty is dropped, without an undo step.
    if (editing?.kind === "item" && editing.isNew) {
      const listKey = LIST_KEYS[editing.section];
      const items = listOf(profile, listKey) as unknown[];
      if (itemIsEmpty(editing.section, items[editing.index]))
        change(
          setList(profile, listKey, removeAt(items, editing.index) as never),
          key,
        );
    }
    setEditing(null);
  };

  const { identity } = profile;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 rounded-card border border-line bg-white p-3">
        <button
          type="button"
          onClick={onPhoto}
          aria-label={photoUrl ? "Changer ma photo" : "Ajouter une photo"}
          className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-bg text-muted"
        >
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed URL of the user's photo
            <img src={photoUrl} alt="" className="size-full object-cover" />
          ) : (
            <Camera aria-hidden="true" size={22} />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-bold text-navy">
            {identity.fullName ?? "Ton nom"}
          </p>
          <p className="truncate text-muted">
            {profile.headline ?? "Ajoute le poste visé"}
          </p>
        </div>
        <EditButton
          label="Modifier l’en-tête"
          onClick={() => open({ kind: "identity" })}
        />
      </div>

      <p className="text-sm text-muted">
        Glisse les poignées pour changer l’ordre, ou utilise les flèches. L’œil
        masque une section sans l’effacer.
      </p>

      <Sortable
        items={order}
        keyOf={(s) => s}
        label={(s) => SECTION_LABELS[s]}
        onMove={(from, to) => onOrder(move(order, from, to))}
        renderItem={(id, i, handle) => {
          const isHidden = hidden.includes(id);
          const name =
            id === "libre" && profile.custom?.title
              ? profile.custom.title
              : SECTION_LABELS[id];
          return (
            <section
              aria-label={name}
              className={cn(
                "rounded-card border border-line bg-white",
                isHidden && "bg-bg",
              )}
            >
              <div className="flex items-center gap-1 py-1 pr-1">
                {handle}
                <h3
                  className={cn(
                    "min-w-0 flex-1 truncate font-semibold",
                    isHidden ? "text-muted line-through" : "text-navy",
                  )}
                >
                  {name}
                  {!hasContent(profile, id) ? (
                    <span className="ml-2 text-sm font-normal text-muted no-underline">
                      vide
                    </span>
                  ) : null}
                </h3>
                <IconButton
                  label={`${isHidden ? "Afficher" : "Masquer"} ${name}`}
                  pressed={!isHidden}
                  onClick={() =>
                    onHidden(
                      isHidden
                        ? hidden.filter((h) => h !== id)
                        : [...hidden, id],
                    )
                  }
                >
                  {isHidden ? <EyeOff size={20} /> : <Eye size={20} />}
                </IconButton>
                <IconButton
                  label={`Monter ${name}`}
                  disabled={i === 0}
                  onClick={() => onOrder(move(order, i, i - 1))}
                >
                  <ArrowUp size={20} />
                </IconButton>
                <IconButton
                  label={`Descendre ${name}`}
                  disabled={i === order.length - 1}
                  onClick={() => onOrder(move(order, i, i + 1))}
                >
                  <ArrowDown size={20} />
                </IconButton>
              </div>
              {isHidden ? null : (
                <div className="border-t border-line px-3 pt-2 pb-3">
                  <SectionBody
                    id={id}
                    profile={profile}
                    change={change}
                    open={open}
                    onRemoved={onRemoved}
                  />
                </div>
              )}
            </section>
          );
        }}
      />

      {editing ? (
        <EditSheet
          key={key}
          editing={editing}
          profile={profile}
          edit={edit}
          onClose={close}
        />
      ) : null}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full text-navy hover:bg-bg disabled:opacity-30 [&>svg]:pointer-events-none"
    >
      {children}
    </button>
  );
}

function EditButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <IconButton label={label} onClick={onClick}>
      <PenLine size={20} aria-hidden="true" />
    </IconButton>
  );
}

function AddButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-2 flex min-h-11 items-center gap-2 rounded-full px-2 font-semibold text-blue hover:bg-blue-50 disabled:opacity-40"
    >
      <Plus aria-hidden="true" size={20} />
      {label}
    </button>
  );
}

function SectionBody({
  id,
  profile,
  change,
  open,
  onRemoved,
}: {
  id: CvSection;
  profile: CvProfile;
  change: Change;
  open: (e: Editing) => void;
  onRemoved: (what: string) => void;
}) {
  if (id === "profil")
    return (
      <div className="flex items-start gap-2">
        <p className="line-clamp-3 flex-1 text-navy">
          {profile.summary ?? (
            <span className="text-muted">
              Quelques lignes sur toi et ce que tu cherches.
            </span>
          )}
        </p>
        <EditButton
          label="Modifier le profil"
          onClick={() => open({ kind: "summary" })}
        />
      </div>
    );

  if (id === "references")
    return (
      <CheckField
        label="Afficher « Références disponibles sur demande »"
        checked={!!profile.referencesOnRequest}
        onChange={(v) => change({ ...profile, referencesOnRequest: v })}
      />
    );

  if (id === "libre")
    return (
      <div className="flex items-start gap-2">
        <p className="flex-1 text-navy">
          {profile.custom?.items.length ? (
            `${profile.custom.items.length} ligne${profile.custom.items.length > 1 ? "s" : ""}`
          ) : (
            <span className="text-muted">
              Une section à toi : associations, publications, distinctions…
            </span>
          )}
        </p>
        <EditButton
          label="Modifier la section libre"
          onClick={() => open({ kind: "custom" })}
        />
      </div>
    );

  if (isTagSection(id)) {
    const tags = listOf(profile, LIST_KEYS[id]);
    return (
      <div className="flex items-start gap-2">
        <p className="flex-1 text-navy">
          {tags.length ? (
            tags.join(" · ")
          ) : (
            <span className="text-muted">Rien pour l’instant.</span>
          )}
        </p>
        <EditButton
          label={`Modifier ${SECTION_LABELS[id]}`}
          onClick={() => open({ kind: "tags", section: id })}
        />
      </div>
    );
  }

  if (!isListSection(id)) return null;
  const section = id;
  const listKey = LIST_KEYS[section];
  const items = listOf(profile, listKey) as unknown[];
  const full = items.length >= LIST_MAX[listKey];
  const add = () => {
    const next = [...items, EMPTY[section]()];
    change(setList(profile, listKey, next as never));
    open({ kind: "item", section, index: next.length - 1, isNew: true });
  };
  return (
    <>
      {items.length ? (
        <Sortable
          items={items}
          keyOf={(_, i) => `${section}-${i}`}
          label={(item) => itemTitle(section, item)}
          onMove={(from, to) =>
            change(setList(profile, listKey, move(items, from, to) as never))
          }
          renderItem={(item, i, handle) => (
            <div className="flex items-center gap-1 rounded-[14px] bg-bg pr-1">
              {handle}
              <button
                type="button"
                onClick={() =>
                  open({ kind: "item", section, index: i, isNew: false })
                }
                className="min-h-11 min-w-0 flex-1 py-2 text-left"
              >
                <span className="block truncate font-semibold text-navy">
                  {itemTitle(section, item)}
                </span>
                {itemSub(section, item) ? (
                  <span className="block truncate text-sm text-muted">
                    {itemSub(section, item)}
                  </span>
                ) : null}
              </button>
              <IconButton
                label={`Monter ${itemTitle(section, item)}`}
                disabled={i === 0}
                onClick={() =>
                  change(
                    setList(profile, listKey, move(items, i, i - 1) as never),
                  )
                }
              >
                <ArrowUp size={18} />
              </IconButton>
              <IconButton
                label={`Supprimer ${itemTitle(section, item)}`}
                onClick={() => {
                  change(
                    setList(profile, listKey, removeAt(items, i) as never),
                  );
                  onRemoved(itemTitle(section, item));
                }}
              >
                <Trash2 size={18} />
              </IconButton>
            </div>
          )}
        />
      ) : (
        <p className="text-muted">Rien pour l’instant.</p>
      )}
      <AddButton
        label={`Ajouter ${ITEM_LABEL[section]}`}
        onClick={add}
        disabled={full}
      />
    </>
  );
}

// --- Sheets ----------------------------------------------------------------------------

function EditSheet({
  editing,
  profile,
  edit,
  onClose,
}: {
  editing: Editing;
  profile: CvProfile;
  edit: (next: CvProfile) => void;
  onClose: () => void;
}) {
  const done = (
    <button
      type="button"
      onClick={onClose}
      className={buttonClasses("primary", "md", "w-full")}
    >
      Terminé
    </button>
  );
  const sheet = (title: string, body: ReactNode) => (
    <Sheet open title={title} onClose={onClose} footer={done}>
      {body}
      <p className="text-sm text-muted">
        Chaque champ est enregistré dès que tu l’écris.
      </p>
    </Sheet>
  );

  switch (editing.kind) {
    case "identity": {
      const id = profile.identity;
      const setId = (patch: Partial<CvProfile["identity"]>) =>
        edit({ ...profile, identity: { ...id, ...patch } });
      return sheet(
        "En-tête du CV",
        <>
          <TextField
            label="Nom complet"
            value={id.fullName}
            maxLength={120}
            autoComplete="name"
            onChange={(v) => setId({ fullName: v })}
          />
          <TextField
            label="Poste visé"
            value={profile.headline}
            maxLength={200}
            hint="Ex. Responsable logistique"
            onChange={(v) => edit({ ...profile, headline: v })}
          />
          <TextField
            label="Téléphone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={id.phone}
            maxLength={40}
            hint="Format +225 07 08 12 34 56"
            onChange={(v) => setId({ phone: v })}
          />
          <TextField
            label="E-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={id.email}
            maxLength={200}
            onChange={(v) => setId({ email: v })}
          />
          <TextField
            label="Ville"
            value={id.city}
            maxLength={80}
            autoComplete="address-level2"
            onChange={(v) => setId({ city: v })}
          />
        </>,
      );
    }
    case "summary":
      return sheet(
        "Profil",
        <AreaField
          label="Ton profil en quelques lignes"
          value={profile.summary}
          maxLength={1500}
          rows={6}
          onChange={(v) => edit({ ...profile, summary: v })}
        />,
      );
    case "custom": {
      const custom = profile.custom ?? { title: "", items: [] };
      const setCustom = (patch: Partial<typeof custom>) => {
        const next = { ...custom, ...patch };
        edit({
          ...profile,
          custom: next.title || next.items.length ? next : null,
        });
      };
      return sheet(
        "Section libre",
        <>
          <TextField
            label="Titre de la section"
            value={custom.title || null}
            maxLength={60}
            hint="Ex. Distinctions"
            onChange={(v) => setCustom({ title: v ?? "" })}
          />
          <BulletsField
            label="Contenu"
            value={custom.items}
            onChange={(items) =>
              setCustom({
                items: items.slice(0, 15).map((x) => x.slice(0, 300)),
              })
            }
          />
        </>,
      );
    }
    case "tags": {
      const listKey = LIST_KEYS[editing.section];
      const hints = TAG_HINTS[editing.section];
      return sheet(
        SECTION_LABELS[editing.section],
        <TagsField
          label={SECTION_LABELS[editing.section]}
          value={listOf(profile, listKey) as string[]}
          max={LIST_MAX[listKey]}
          maxLength={hints.maxLength}
          placeholder={hints.placeholder}
          onChange={(v) => edit(setList(profile, listKey, v as never))}
        />,
      );
    }
    case "item": {
      const listKey = LIST_KEYS[editing.section];
      const items = listOf(profile, listKey) as unknown[];
      const item = items[editing.index];
      if (item === undefined) return null;
      const save = (next: unknown) =>
        edit(
          setList(
            profile,
            listKey,
            replaceAt(items, editing.index, next) as never,
          ),
        );
      const title = `${editing.isNew ? "Ajouter" : "Modifier"} ${ITEM_LABEL[editing.section]}`;
      return sheet(
        title,
        <ItemFields section={editing.section} item={item} save={save} />,
      );
    }
  }
}

function ItemFields({
  section,
  item,
  save,
}: {
  section: Exclude<ListSection, TagSection>;
  item: unknown;
  save: (next: unknown) => void;
}) {
  switch (section) {
    case "experience": {
      const e = item as CvExperience;
      const set = (patch: Partial<CvExperience>) => save({ ...e, ...patch });
      return (
        <>
          <TextField
            label="Poste"
            required
            autoFocus
            value={e.title || null}
            maxLength={160}
            onChange={(v) => set({ title: v ?? "" })}
          />
          <TextField
            label="Entreprise"
            value={e.company}
            maxLength={160}
            onChange={(v) => set({ company: v })}
          />
          <TextField
            label="Ville"
            value={e.city}
            maxLength={80}
            onChange={(v) => set({ city: v })}
          />
          <div className="grid grid-cols-2 gap-3">
            <MonthField
              label="Début"
              value={e.start}
              onChange={(v) => set({ start: v })}
            />
            <MonthField
              label="Fin"
              value={e.current ? null : e.end}
              disabled={e.current}
              error={e.current ? null : periodError(e.start, e.end)}
              onChange={(v) => set({ end: v })}
            />
          </div>
          <CheckField
            label="J’occupe ce poste actuellement"
            checked={e.current}
            onChange={(v) => set({ current: v, end: v ? null : e.end })}
          />
          <BulletsField
            label="Ce que tu as fait"
            value={e.bullets}
            onChange={(bullets) => set({ bullets })}
          />
        </>
      );
    }
    case "formation": {
      const e = item as CvEducation;
      const set = (patch: Partial<CvEducation>) => save({ ...e, ...patch });
      return (
        <>
          <TextField
            label="Diplôme"
            required
            autoFocus
            value={e.degree || null}
            maxLength={200}
            hint="Ex. BTS Logistique"
            onChange={(v) => set({ degree: v ?? "" })}
          />
          <TextField
            label="École ou université"
            value={e.school}
            maxLength={200}
            onChange={(v) => set({ school: v })}
          />
          <YearField value={e.year} onChange={(year) => set({ year })} />
        </>
      );
    }
    case "projets": {
      const p = item as CvProject;
      const set = (patch: Partial<CvProject>) => save({ ...p, ...patch });
      return (
        <>
          <TextField
            label="Nom du projet"
            required
            autoFocus
            value={p.name || null}
            maxLength={160}
            onChange={(v) => set({ name: v ?? "" })}
          />
          <AreaField
            label="Ce que tu as fait"
            value={p.description}
            maxLength={400}
            rows={3}
            onChange={(v) => set({ description: v })}
          />
          <TextField
            label="Lien (facultatif)"
            type="url"
            inputMode="url"
            value={p.link}
            maxLength={200}
            onChange={(v) => set({ link: v })}
          />
        </>
      );
    }
    case "benevolat": {
      const v = item as CvVolunteering;
      const set = (patch: Partial<CvVolunteering>) => save({ ...v, ...patch });
      return (
        <>
          <TextField
            label="Rôle"
            required
            autoFocus
            value={v.role || null}
            maxLength={160}
            hint="Ex. Trésorier"
            onChange={(x) => set({ role: x ?? "" })}
          />
          <TextField
            label="Association"
            value={v.organization}
            maxLength={160}
            onChange={(x) => set({ organization: x })}
          />
          <div className="grid grid-cols-2 gap-3">
            <MonthField
              label="Début"
              value={v.start}
              onChange={(x) => set({ start: x })}
            />
            <MonthField
              label="Fin"
              value={v.end}
              error={periodError(v.start, v.end)}
              onChange={(x) => set({ end: x })}
            />
          </div>
          <AreaField
            label="Ce que tu as fait"
            value={v.description}
            maxLength={400}
            rows={3}
            onChange={(x) => set({ description: x })}
          />
        </>
      );
    }
  }
}

function YearField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  const [text, setText] = useState(value ?? "");
  const valid = !text || /^\d{4}$/.test(text);
  return (
    <TextFieldShell
      label="Année d’obtention"
      error={valid ? null : "Écris l’année sur 4 chiffres, ex. 2021."}
    >
      {(id) => (
        <input
          id={id}
          inputMode="numeric"
          maxLength={4}
          value={text}
          aria-invalid={!valid}
          onChange={(e) => {
            const t = e.target.value.replace(/\D/g, "");
            setText(t);
            onChange(/^\d{4}$/.test(t) ? t : null);
          }}
          className="min-h-11 w-full rounded-[14px] border border-line bg-white px-3 py-2 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
        />
      )}
    </TextFieldShell>
  );
}

function TextFieldShell({
  label,
  error,
  children,
}: {
  label: string;
  error: string | null;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold text-navy">
        {label}
      </label>
      {children(id)}
      {error ? (
        <p role="alert" className="text-sm font-semibold text-[#b3262b]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
