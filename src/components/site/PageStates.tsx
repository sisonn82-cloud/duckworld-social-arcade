import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function PageError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-extrabold">Não deu para carregar</h1>
      <p className="mt-2 text-muted-foreground">Confira sua internet e tente de novo.</p>
      <Button
        variant="brick"
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Tentar de novo
      </Button>
    </div>
  );
}

export function PageNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-extrabold">Não encontramos isso</h1>
      <Button asChild variant="brick" className="mt-6">
        <Link to="/jogos">Ver os jogos</Link>
      </Button>
    </div>
  );
}
