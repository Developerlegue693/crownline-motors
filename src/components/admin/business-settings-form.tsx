"use client"

import { useActionState, useId, useState } from "react"
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react"

import { SparePartDeliveryStepsEditor } from "@/components/admin/spare-part-delivery-steps-editor"
import {
  updateBusinessSettingsAction,
  type SettingsFormState,
} from "@/lib/actions/settings.actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { BusinessSettingsDTO } from "@/lib/queries/settings.queries"

const INITIAL_STATE: SettingsFormState = { status: "idle" }

interface BusinessSettingsFormProps {
  settings: BusinessSettingsDTO
}

/** Formats a running total the same way the server will read it. */
function toHundredths(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0
}

export function BusinessSettingsForm({ settings }: BusinessSettingsFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateBusinessSettingsAction,
    INITIAL_STATE
  )

  /**
   * Local copies of the three percentages, purely to show a running total.
   *
   * This is presentation, not validation — the server's Zod schema is what
   * decides whether a split is acceptable, and it re-checks regardless of
   * what this component believes. The total is here because "must add up to
   * 100%" is a rule an operator should be able to satisfy while typing,
   * rather than discovering after a failed save.
   */
  const [initial, setInitial] = useState(String(settings.defaultInitialPercentage))
  const [mombasa, setMombasa] = useState(String(settings.defaultMombasaPercentage))
  const [final, setFinal] = useState(String(settings.defaultFinalPercentage))

  const totalHundredths =
    toHundredths(initial) + toHundredths(mombasa) + toHundredths(final)
  const balances = totalHundredths === 10_000

  const whatsappId = useId()
  const initialId = useId()
  const mombasaId = useId()
  const finalId = useId()
  const validityId = useId()
  const paymentInstructionsId = useId()
  const termsId = useId()

  const fieldError = (name: string) => state.fieldErrors?.[name]?.[0]

  return (
    <form action={formAction} className="flex flex-col gap-8" noValidate>
      {state.status === "success" ? (
        <Alert>
          <CheckCircle2 aria-hidden="true" className="text-gold-ink" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      {state.status === "error" ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      {/* ── Contact ─────────────────────────────────────────── */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-h3 font-semibold">Customer contact</h2>
          <p className="max-w-2xl text-small text-muted-foreground">
            The WhatsApp number customers reach you on. Stored here rather than in
            each page, so changing it is one edit.
          </p>
        </div>

        <div className="flex max-w-md flex-col gap-2">
          <Label htmlFor={whatsappId}>WhatsApp number</Label>
          <Input
            id={whatsappId}
            name="whatsappNumber"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="+211900000000"
            defaultValue={settings.whatsappNumber}
            aria-invalid={fieldError("whatsappNumber") ? true : undefined}
            aria-describedby={`${whatsappId}-hint`}
          />
          <p id={`${whatsappId}-hint`} className="text-small text-muted-foreground">
            Full international format. Leave empty to hide every WhatsApp button
            rather than link customers to a number that does not answer.
          </p>
          {fieldError("whatsappNumber") ? (
            <p className="text-small text-destructive">
              {fieldError("whatsappNumber")}
            </p>
          ) : null}
        </div>
      </section>

      {/* ── Payment structure ───────────────────────────────── */}
      <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-h3 font-semibold">Payment stages</h2>
          <p className="max-w-2xl text-small text-muted-foreground">
            How a vehicle&rsquo;s agreed price is split across the three payments a
            customer makes. These are the defaults applied to{" "}
            <strong className="font-semibold text-foreground">new orders only</strong>
            {" "}— each order keeps its own copy from the day it was accepted, so
            changing these never alters what an existing customer already agreed to.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              id: initialId,
              name: "defaultInitialPercentage",
              label: "Initial payment",
              hint: "On order confirmation, before procurement",
              value: initial,
              onChange: setInitial,
            },
            {
              id: mombasaId,
              name: "defaultMombasaPercentage",
              label: "Mombasa payment",
              hint: "On arrival at Mombasa",
              value: mombasa,
              onChange: setMombasa,
            },
            {
              id: finalId,
              name: "defaultFinalPercentage",
              label: "Final payment",
              hint: "Before release to the customer",
              value: final,
              onChange: setFinal,
            },
          ].map((field) => (
            <div key={field.name} className="flex flex-col gap-2">
              <Label htmlFor={field.id}>{field.label}</Label>
              <div className="relative">
                <Input
                  id={field.id}
                  name={field.name}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step="0.01"
                  required
                  className="pr-8"
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                  aria-invalid={fieldError(field.name) ? true : undefined}
                  aria-describedby={`${field.id}-hint`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-small text-muted-foreground"
                >
                  %
                </span>
              </div>
              <p id={`${field.id}-hint`} className="text-small text-muted-foreground">
                {field.hint}
              </p>
              {fieldError(field.name) ? (
                <p className="text-small text-destructive">{fieldError(field.name)}</p>
              ) : null}
            </div>
          ))}
        </div>

        {/*
          Live total. `aria-live="polite"` so a screen-reader user hears the
          running figure change as they type, rather than only discovering
          the imbalance when the save is rejected.
        */}
        <div
          aria-live="polite"
          className={cn(
            "flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-small",
            balances
              ? "border-border bg-secondary/50 text-muted-foreground"
              : "border-destructive/40 bg-destructive/5 text-destructive"
          )}
        >
          <span>Total across the three stages</span>
          <span className="font-semibold tabular-nums">
            {(totalHundredths / 100).toFixed(2)}%
            {balances ? "" : " — must be 100%"}
          </span>
        </div>
      </section>

      {/* ── Quotation defaults ──────────────────────────────── */}
      <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-h3 font-semibold">Quotation defaults</h2>
          <p className="max-w-2xl text-small text-muted-foreground">
            What every new quotation starts from. Each is{" "}
            <strong className="font-semibold text-foreground">copied onto a quote</strong>{" "}
            the first time you price it and can be edited there, so changing
            anything here never alters a quotation a customer is already
            holding.
          </p>
        </div>

        <div className="flex max-w-xs flex-col gap-2">
          <Label htmlFor={validityId}>Valid for</Label>
          <div className="relative">
            <Input
              id={validityId}
              name="quoteValidityDays"
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              step="1"
              required
              className="pr-14"
              defaultValue={settings.quoteValidityDays}
              aria-invalid={fieldError("quoteValidityDays") ? true : undefined}
              aria-describedby={`${validityId}-hint`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-small text-muted-foreground"
            >
              days
            </span>
          </div>
          <p id={`${validityId}-hint`} className="text-small text-muted-foreground">
            Freight rates and auction stock move, so a quotation has an end
            date. You can extend any individual quote.
          </p>
          {fieldError("quoteValidityDays") ? (
            <p className="text-small text-destructive">
              {fieldError("quoteValidityDays")}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={paymentInstructionsId}>Payment instructions</Label>
          <Textarea
            id={paymentInstructionsId}
            name="quotePaymentInstructions"
            rows={6}
            maxLength={2000}
            placeholder={
              "Bank transfer\nCrownline Motors Ltd\nAccount 0000000000 — Bank name, Juba\nSWIFT: XXXXXXXX\n\nMobile money\n+211 900 000 000 (Crownline Motors)"
            }
            defaultValue={settings.quotePaymentInstructions ?? ""}
            aria-invalid={fieldError("quotePaymentInstructions") ? true : undefined}
            aria-describedby={`${paymentInstructionsId}-hint`}
          />
          <p
            id={`${paymentInstructionsId}-hint`}
            className="max-w-2xl text-small text-muted-foreground"
          >
            Your bank and mobile-money details, printed on every quotation PDF
            and included in a text-only WhatsApp or email quotation. Nothing
            here is shown anywhere on the public site — only on a quotation
            sent to the customer it belongs to.
          </p>
          {fieldError("quotePaymentInstructions") ? (
            <p className="text-small text-destructive">
              {fieldError("quotePaymentInstructions")}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={termsId}>Standard terms</Label>
          <Textarea
            id={termsId}
            name="quoteTerms"
            rows={5}
            maxLength={3000}
            placeholder={
              "Prices are quoted in US dollars and are subject to the validity date above.\nShipping and clearing figures are estimates until the vessel and customs entry are confirmed."
            }
            defaultValue={settings.quoteTerms ?? ""}
            aria-invalid={fieldError("quoteTerms") ? true : undefined}
            aria-describedby={`${termsId}-hint`}
          />
          <p id={`${termsId}-hint`} className="max-w-2xl text-small text-muted-foreground">
            Printed under the figures on every quotation. Keep it to what the
            business can honour — this is the text a customer will hold you to.
          </p>
          {fieldError("quoteTerms") ? (
            <p className="text-small text-destructive">{fieldError("quoteTerms")}</p>
          ) : null}
        </div>
      </section>

      {/* ── How a spare part reaches the customer ───────────── */}
      <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-h3 font-semibold">
            How a spare part reaches the customer
          </h2>
          <p className="max-w-2xl text-small text-muted-foreground">
            Shown on{" "}
            <strong className="font-semibold text-foreground">
              every spare-part page
            </strong>
            , under the part&rsquo;s details. It is what reassures someone in
            Juba that a part ordered from Japan actually arrives, so keep each
            step to something the business can honour. These are parts only —
            the vehicle import timeline is separate and lives on{" "}
            <em>How It Works</em>.
          </p>
        </div>

        <SparePartDeliveryStepsEditor
          steps={settings.sparePartDeliverySteps}
          error={fieldError("sparePartDeliverySteps")}
        />
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 aria-hidden="true" className="animate-spin" />
              Saving
            </>
          ) : (
            "Save settings"
          )}
        </Button>
        {/*
          Not disabled when the total is wrong. A disabled submit with no
          explanation is the most common way a form becomes unusable — the
          running total above already says what is wrong, and the server
          gives a precise message if they submit anyway.
        */}
      </div>
    </form>
  )
}
