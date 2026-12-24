import React, { Fragment } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { getGlobalLinkComponent } from "@/components/fsui/fscommon";

import { getDocumentTitle } from "./document-title";
import { usePageInfo } from "./store";

/**
 * Top chrome band: navigation affordances only. It scrolls away with the page;
 * the page header below it is what stays pinned.
 */
export const ChromeBar = ({ appName }: { appName?: string }) => {
  const Link = getGlobalLinkComponent();
  const pageInfo = usePageInfo();

  return (
    <Fragment>
      <title>{getDocumentTitle(pageInfo, appName)}</title>
      <header className="border-border/50 flex h-12 shrink-0 items-center gap-2 border-b">
        <div className="flex min-w-0 flex-1 items-center gap-2 px-6">
          <SidebarTrigger className="-ml-1 cursor-pointer" />
          <Separator
            orientation="vertical"
            className="mr-2 hidden data-[orientation=vertical]:h-4 md:block"
          />
          {(pageInfo?.breadcrumbs?.length ?? 0) > 0 && (
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap whitespace-nowrap">
                {pageInfo?.breadcrumbs?.map((breadcrumb, index, array) => {
                  const isLast = index === array.length - 1;
                  return (
                    <React.Fragment
                      key={`${breadcrumb.title}-${breadcrumb.href ?? index}`}
                    >
                      <BreadcrumbItem
                        className={cn(
                          "hidden md:block",
                          // The last one is cut, the others keep their size.
                          isLast ? "min-w-0" : "shrink-0",
                        )}
                      >
                        {isLast ? (
                          <BreadcrumbPage
                            title={breadcrumb.title}
                            className="block max-w-[40ch] truncate"
                          >
                            {breadcrumb.title}
                          </BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink
                            asChild
                            href={breadcrumb.href}
                          >
                            <Link
                              href={breadcrumb.href}
                              title={breadcrumb.title}
                            >
                              {breadcrumb.title}
                            </Link>
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                      {!isLast && (
                        <BreadcrumbSeparator className="hidden md:block" />
                      )}
                    </React.Fragment>
                  );
                })}
              </BreadcrumbList>
            </Breadcrumb>
          )}
        </div>
      </header>
    </Fragment>
  );
};
