import { redirect } from "next/navigation";
import { getProtectionCode, isProtectionEnabled } from "../../lib/protection";

const getSearchParam = (
  searchParams: Record<string, string | string[] | undefined>,
  key: string,
) => {
  const value = searchParams[key];

  return Array.isArray(value) ? value[0] : value;
};

export default async function ProtectedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isProtectionEnabled()) {
    redirect("/");
  }

  const resolvedSearchParams = await searchParams;
  const from = getSearchParam(resolvedSearchParams, "from") || "/";
  const hasError = getSearchParam(resolvedSearchParams, "error") === "1";
  const isMisconfigured = !getProtectionCode();

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-screen-sm flex-col justify-center px-4 py-16">
        <div className="rounded-geist border border-unfocused-border-color bg-background p-geist shadow-[0_0_120px_rgba(0,0,0,0.12)]">
          <div className="mb-8 flex flex-col gap-3">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-subtitle">
              Protected preview
            </p>
            <h1 className="text-3xl font-semibold tracking-[-0.04em]">
              Passwort erforderlich
            </h1>
            <p className="max-w-prose text-sm leading-6 text-subtitle">
              Diese Remotion-Oberfläche ist geschützt. Gib den Zugriffscode ein,
              um das Frontend und die Render-API freizuschalten.
            </p>
          </div>

          <form action="/api/protected" method="post" className="flex flex-col gap-4">
            <input type="hidden" name="from" value={from} />
            <div className="flex flex-col gap-1">
              <label
                htmlFor="protected-code"
                className="text-sm font-medium text-foreground"
              >
                Passwort
              </label>
              <input
                id="protected-code"
                name="code"
                type="password"
                autoComplete="current-password"
                autoFocus
                disabled={isMisconfigured}
                className="leading-[1.7] block w-full rounded-geist bg-background p-geist-half text-foreground text-sm border border-unfocused-border-color transition-colors duration-150 ease-in-out focus:border-focused-border-color outline-none disabled:bg-button-disabled-color disabled:text-disabled-text-color disabled:cursor-not-allowed"
              />
            </div>

            {hasError ? (
              <p className="text-sm leading-6 text-geist-error">
                Der eingegebene Code ist nicht korrekt.
              </p>
            ) : null}

            {isMisconfigured ? (
              <p className="text-sm leading-6 text-geist-error">
                PROTECTED_CODE ist nicht gesetzt. Bitte konfiguriere die
                Umgebungsvariable, bevor der geschützte Bereich genutzt wird.
              </p>
            ) : null}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isMisconfigured}
                className="border-foreground border rounded-geist bg-foreground text-background px-geist-half font-geist h-10 font-medium transition-all duration-150 ease-in-out inline-flex items-center appearance-none text-sm hover:bg-background hover:text-foreground hover:border-focused-border-color disabled:bg-button-disabled-color disabled:text-disabled-text-color disabled:border-unfocused-border-color disabled:cursor-not-allowed"
              >
                Freischalten
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
