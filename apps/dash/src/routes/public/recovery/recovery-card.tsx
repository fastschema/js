import { useFastSchema } from "fastschema/react";

import { BrandLogo, getGlobalLinkComponent } from "@/components/fsui/fscommon";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import type { ReactNode } from "react";

interface RecoveryCardProps {
  title: string;
  description: ReactNode;
  children?: ReactNode;
  showLogin?: boolean;
}

export const RecoveryCard = ({
  title,
  description,
  children,
  showLogin = true,
}: RecoveryCardProps) => {
  const Link = getGlobalLinkComponent();
  const { fastschema } = useFastSchema();
  const brand = fastschema.brand();

  return (
    <main className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <title>{`${title} - ${brand.name}`}</title>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2 self-center text-2xl">
          <span className="flex size-12 items-center justify-center">
            <BrandLogo logo={brand.logo} />
          </span>
          <span className="font-semibold">{brand.name}</span>
        </div>
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">
              <h1>{title}</h1>
            </CardTitle>
            <CardDescription role="status">{description}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {children}
            {showLogin && (
              <Link
                href="/login"
                className="self-center text-sm underline-offset-4 hover:underline"
              >
                Back to login
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
};
