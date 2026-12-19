"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useDeleteAccount } from "@/hooks/useDeleteAccount";
import { useSignOut } from "@/hooks/useSignOut";

function Row({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-sm font-semibold">{title}</b>
        <span className="text-[13px] text-text-2">{detail}</span>
      </div>
      {children}
    </div>
  );
}

export default function DataSection({ email }: { email: string }) {
  return (
    <section aria-labelledby="data-heading" className="flex flex-col gap-2">
      <h2
        id="data-heading"
        className="text-[11px] font-semibold tracking-[0.06em] text-text-3"
      >
        YOUR DATA
      </h2>
      <div className="rounded-xl bg-raised">
        <Row
          title="Privacy note"
          detail="What is stored, where, and who sees it."
        >
          <Button asChild size="sm" variant="secondary">
            <Link href="/privacy">Read</Link>
          </Button>
        </Row>
        <Row
          title="Delete my account"
          detail="Removes your words, cards, lists, videos and sign-in. This can't be undone."
        >
          <DeleteAccountDialog email={email} />
        </Row>
      </div>
    </section>
  );
}

function DeleteAccountDialog({ email }: { email: string }) {
  const [typed, setTyped] = useState("");
  const deletion = useDeleteAccount();
  const { signOut, signingOut } = useSignOut();
  const busy = deletion.isPending || deletion.isSuccess || signingOut;
  const confirmed = typed.trim().toLowerCase() === email.toLowerCase();

  const remove = () =>
    deletion.mutate(undefined, {
      onSuccess: () => signOut(),
    });

  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open) {
          setTyped("");
          deletion.reset();
        }
      }}
    >
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="destructive">
          Delete account…
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            Everything goes at once: your words and cards, lists and reviews,
            the videos you added with their subtitles, your settings and your
            sign-in. Backups that still hold it expire within 30 days.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <label className="flex flex-col gap-1.5 text-sm">
          <span>
            Type <b>{email}</b> to confirm
          </span>
          <Input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
          />
        </label>
        {deletion.isError && (
          <Alert variant="destructive">
            <AlertDescription>
              Couldn&apos;t delete your account. Nothing was removed; try again.
            </AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={!confirmed || busy}
            onClick={remove}
          >
            {busy && <Spinner aria-hidden="true" />}
            Delete my account
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
