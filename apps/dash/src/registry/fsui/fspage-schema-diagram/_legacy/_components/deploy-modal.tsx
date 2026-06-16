/* eslint-disable max-lines */
import { useForm } from "@tanstack/react-form";
import {
  Globe,
  Database,
  Mail,
  Cloud,
  KeyRound,
  User,
  Check,
  ChevronLeft,
  ChevronRight,
  Rocket,
  Loader2,
  CheckCircle2,
  Circle,
} from "lucide-react";
import React, { useState, useMemo } from "react";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { FormFieldError } from "./form-field-error";

import type { SchemaFile } from "../schema";

// Field-level validation schemas
const subdomainSchema = z
  .string()
  .min(3, "Min 3 characters")
  .regex(/^[a-z0-9-]+$/, "Only lowercase, numbers, hyphens");
const firstNameSchema = z.string().min(1, "First name is required");
const lastNameSchema = z.string().min(1, "Last name is required");
const emailSchema = z.string().email("Invalid email format");
const usernameSchema = z
  .string()
  .min(1, "Username is required")
  .regex(/^[a-z0-9_]+$/i, "Only letters, numbers, underscores");
const passwordSchema = z.string().min(8, "Min 8 characters");

interface DeployModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schemas: SchemaFile[];
}

type DeploymentStep =
  | "queuing"
  | "provisioning"
  | "initializing"
  | "checking"
  | "complete";

const STEPS = [
  { id: 1, title: "Subdomain", icon: Globe },
  { id: 2, title: "Configuration", icon: Database },
  { id: 3, title: "Super Admin", icon: User },
  { id: 4, title: "Preview", icon: Check },
  { id: 5, title: "Deploy", icon: Rocket },
];

const DEPLOYMENT_STEPS: { step: DeploymentStep; label: string }[] = [
  { step: "queuing", label: "Queuing deployment..." },
  { step: "provisioning", label: "Provisioning resources..." },
  { step: "initializing", label: "Initializing database..." },
  { step: "checking", label: "Checking deployment..." },
  { step: "complete", label: "Deployment complete!" },
];

const generateSubdomain = () => {
  const adjectives = [
    "swift",
    "bright",
    "cool",
    "fast",
    "smart",
    "agile",
    "bold",
    "keen",
  ];
  const nouns = ["api", "app", "hub", "lab", "dev", "pro", "io", "sys"];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 1000);
  return `${adj}-${noun}-${num}`;
};

export const DeployModal: React.FC<DeployModalProps> = ({
  open,
  onOpenChange,
  schemas,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentStep, setDeploymentStep] = useState<DeploymentStep | null>(
    null,
  );
  const [deploymentProgress, setDeploymentProgress] = useState(0);

  const form = useForm({
    defaultValues: {
      subdomain: generateSubdomain(),
      dbType: "postgres" as "mysql" | "sqlite" | "postgres",
      smtp: { host: "", port: "587", username: "", password: "", from: "" },
      s3: {
        endpoint: "",
        accessKey: "",
        secretKey: "",
        bucket: "",
        region: "",
      },
      oauth: {
        google: { clientId: "", clientSecret: "" },
        facebook: { appId: "", appSecret: "" },
        github: { clientId: "", clientSecret: "" },
      },
      admin: {
        firstName: "",
        lastName: "",
        email: "",
        username: "",
        password: "",
      },
    },
  });

  const handleNext = () => {
    if (currentStep < 5) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const simulateDeployment = async () => {
    setIsDeploying(true);
    setDeploymentProgress(0);

    const steps: DeploymentStep[] = [
      "queuing",
      "provisioning",
      "initializing",
      "checking",
      "complete",
    ];

    for (let i = 0; i < steps.length; i++) {
      setDeploymentStep(steps[i]);
      setDeploymentProgress(((i + 1) / steps.length) * 100);

      if (steps[i] !== "complete") {
        await new Promise((resolve) =>
          setTimeout(resolve, 1500 + Math.random() * 1000),
        );
      }
    }

    setIsDeploying(false);
  };

  const handleClose = () => {
    if (!isDeploying) {
      onOpenChange(false);
      setTimeout(() => {
        setCurrentStep(1);
        setDeploymentStep(null);
        setDeploymentProgress(0);
        form.setFieldValue("subdomain", generateSubdomain());
      }, 200);
    }
  };

  const canProceed = useMemo(() => {
    const values = form.state.values;
    switch (currentStep) {
      case 1: {
        return (
          values.subdomain.length >= 3 && /^[a-z0-9-]+$/.test(values.subdomain)
        );
      }
      case 2: {
        return values.dbType !== undefined;
      }
      case 3: {
        return (
          values.admin.firstName &&
          values.admin.lastName &&
          values.admin.email &&
          values.admin.username &&
          values.admin.password.length >= 8
        );
      }
      case 4: {
        return true;
      }
      case 5: {
        return deploymentStep === "complete";
      }
      default: {
        return false;
      }
    }
  }, [currentStep, form.state.values, deploymentStep]);

  const config = form.state.values;

  return (
    <Dialog
      open={open}
      onOpenChange={handleClose}
    >
      <DialogContent className="flex h-[85vh] max-w-3xl flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="text-primary h-5 w-5" />
            Deploy Backend Service
          </DialogTitle>
          <DialogDescription>
            Configure and deploy your backend service with the generated
            schemas.
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="flex items-center justify-between px-2 py-2">
          {STEPS.map((step, index) => (
            <React.Fragment key={step.id}>
              <div className="flex flex-col items-center gap-0.5">
                <div
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors",
                    currentStep === step.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : currentStep > step.id
                        ? "border-primary text-primary"
                        : "border-muted-foreground/30 text-muted-foreground",
                  )}
                >
                  {currentStep > step.id ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <step.icon className="h-3.5 w-3.5" />
                  )}
                </div>
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    currentStep >= step.id
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {step.title}
                </span>
              </div>
              {index < STEPS.length - 1 && (
                <div
                  className={cn(
                    "mx-1 h-0.5 flex-1",
                    currentStep > step.id
                      ? "bg-primary"
                      : "bg-muted-foreground/30",
                  )}
                />
              )}
            </React.Fragment>
          ))}
        </div>

        <Separator />

        {/* Step Content */}
        <ScrollArea className="min-h-0 flex-1">
          <div className="px-1 py-4">
            {/* Step 1: Subdomain */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-muted-foreground text-sm font-medium">
                  Choose Your Subdomain
                </h3>

                <form.Field
                  name="subdomain"
                  validators={{
                    onChange: ({ value }) => {
                      const result = subdomainSchema.safeParse(value);
                      return result.success
                        ? undefined
                        : result.error.issues[0]?.message;
                    },
                  }}
                  children={(field) => (
                    <div className="space-y-2">
                      <Label htmlFor="subdomain">Subdomain</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="subdomain"
                          value={field.state.value}
                          onChange={(e) =>
                            field.handleChange(
                              e.target.value
                                .toLowerCase()
                                .replace(/[^a-z0-9-]/g, ""),
                            )
                          }
                          onBlur={field.handleBlur}
                          placeholder="my-api"
                          className="font-mono"
                        />
                        <span className="text-muted-foreground whitespace-nowrap">
                          .backend.app
                        </span>
                      </div>
                      <FormFieldError
                        errors={field.state.meta.errors as string[]}
                      />
                      <p className="text-muted-foreground text-xs">
                        Use lowercase letters, numbers, and hyphens only.
                      </p>
                      {field.state.value && field.state.value.length >= 3 && (
                        <div className="bg-muted rounded-lg p-3">
                          <p className="text-sm">
                            Your API will be available at:{" "}
                            <span className="text-primary font-mono font-medium">
                              https://{field.state.value}.backend.app
                            </span>
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                />
              </div>
            )}

            {/* Step 2: System Configuration */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <Tabs
                  defaultValue="database"
                  className="w-full"
                >
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger
                      value="database"
                      className="gap-2"
                    >
                      <Database className="h-4 w-4" />
                      Database
                    </TabsTrigger>
                    <TabsTrigger
                      value="smtp"
                      className="gap-2"
                    >
                      <Mail className="h-4 w-4" />
                      SMTP
                    </TabsTrigger>
                    <TabsTrigger
                      value="s3"
                      className="gap-2"
                    >
                      <Cloud className="h-4 w-4" />
                      S3 Storage
                    </TabsTrigger>
                    <TabsTrigger
                      value="oauth"
                      className="gap-2"
                    >
                      <KeyRound className="h-4 w-4" />
                      OAuth
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent
                    value="database"
                    className="mt-4 space-y-4"
                  >
                    <form.Field
                      name="dbType"
                      children={(field) => (
                        <div className="space-y-3">
                          <Label>Database Type</Label>
                          <Select
                            value={field.state.value}
                            onValueChange={(
                              value: "mysql" | "sqlite" | "postgres",
                            ) => field.handleChange(value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select database type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="postgres">
                                PostgreSQL
                              </SelectItem>
                              <SelectItem value="mysql">MySQL</SelectItem>
                              <SelectItem value="sqlite">SQLite</SelectItem>
                            </SelectContent>
                          </Select>
                          <p className="text-muted-foreground text-xs">
                            PostgreSQL is recommended for production
                            deployments.
                          </p>
                        </div>
                      )}
                    />
                  </TabsContent>

                  <TabsContent
                    value="smtp"
                    className="mt-4 space-y-4"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <form.Field
                        name="smtp.host"
                        children={(field) => (
                          <div className="space-y-2">
                            <Label htmlFor="smtp-host">SMTP Host</Label>
                            <Input
                              id="smtp-host"
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              onBlur={field.handleBlur}
                              placeholder="smtp.example.com"
                            />
                          </div>
                        )}
                      />
                      <form.Field
                        name="smtp.port"
                        children={(field) => (
                          <div className="space-y-2">
                            <Label htmlFor="smtp-port">Port</Label>
                            <Input
                              id="smtp-port"
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              onBlur={field.handleBlur}
                              placeholder="587"
                            />
                          </div>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <form.Field
                        name="smtp.username"
                        children={(field) => (
                          <div className="space-y-2">
                            <Label htmlFor="smtp-username">Username</Label>
                            <Input
                              id="smtp-username"
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              onBlur={field.handleBlur}
                              placeholder="user@example.com"
                            />
                          </div>
                        )}
                      />
                      <form.Field
                        name="smtp.password"
                        children={(field) => (
                          <div className="space-y-2">
                            <Label htmlFor="smtp-password">Password</Label>
                            <Input
                              id="smtp-password"
                              type="password"
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              onBlur={field.handleBlur}
                              placeholder="••••••••"
                            />
                          </div>
                        )}
                      />
                    </div>
                    <form.Field
                      name="smtp.from"
                      children={(field) => (
                        <div className="space-y-2">
                          <Label htmlFor="smtp-from">From Address</Label>
                          <Input
                            id="smtp-from"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                            onBlur={field.handleBlur}
                            placeholder="noreply@example.com"
                          />
                          {field.state.meta.isTouched &&
                            field.state.meta.errors.length > 0 && (
                              <p className="text-destructive text-xs">
                                {field.state.meta.errors.join(", ")}
                              </p>
                            )}
                        </div>
                      )}
                    />
                  </TabsContent>

                  <TabsContent
                    value="s3"
                    className="mt-4 space-y-4"
                  >
                    <form.Field
                      name="s3.endpoint"
                      children={(field) => (
                        <div className="space-y-2">
                          <Label htmlFor="s3-endpoint">S3 Endpoint</Label>
                          <Input
                            id="s3-endpoint"
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                            onBlur={field.handleBlur}
                            placeholder="https://s3.amazonaws.com"
                          />
                          {field.state.meta.isTouched &&
                            field.state.meta.errors.length > 0 && (
                              <p className="text-destructive text-xs">
                                {field.state.meta.errors.join(", ")}
                              </p>
                            )}
                        </div>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <form.Field
                        name="s3.accessKey"
                        children={(field) => (
                          <div className="space-y-2">
                            <Label htmlFor="s3-access-key">Access Key</Label>
                            <Input
                              id="s3-access-key"
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              onBlur={field.handleBlur}
                              placeholder="AKIAIOSFODNN7EXAMPLE"
                            />
                          </div>
                        )}
                      />
                      <form.Field
                        name="s3.secretKey"
                        children={(field) => (
                          <div className="space-y-2">
                            <Label htmlFor="s3-secret-key">Secret Key</Label>
                            <Input
                              id="s3-secret-key"
                              type="password"
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              onBlur={field.handleBlur}
                              placeholder="••••••••"
                            />
                          </div>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <form.Field
                        name="s3.bucket"
                        children={(field) => (
                          <div className="space-y-2">
                            <Label htmlFor="s3-bucket">Bucket Name</Label>
                            <Input
                              id="s3-bucket"
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              onBlur={field.handleBlur}
                              placeholder="my-bucket"
                            />
                          </div>
                        )}
                      />
                      <form.Field
                        name="s3.region"
                        children={(field) => (
                          <div className="space-y-2">
                            <Label htmlFor="s3-region">Region</Label>
                            <Input
                              id="s3-region"
                              value={field.state.value}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              onBlur={field.handleBlur}
                              placeholder="us-east-1"
                            />
                          </div>
                        )}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent
                    value="oauth"
                    className="mt-4 space-y-6"
                  >
                    {/* Google */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Google</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <form.Field
                          name="oauth.google.clientId"
                          children={(field) => (
                            <div className="space-y-2">
                              <Label htmlFor="google-client-id">
                                Client ID
                              </Label>
                              <Input
                                id="google-client-id"
                                value={field.state.value}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                onBlur={field.handleBlur}
                                placeholder="xxx.apps.googleusercontent.com"
                              />
                            </div>
                          )}
                        />
                        <form.Field
                          name="oauth.google.clientSecret"
                          children={(field) => (
                            <div className="space-y-2">
                              <Label htmlFor="google-client-secret">
                                Client Secret
                              </Label>
                              <Input
                                id="google-client-secret"
                                type="password"
                                value={field.state.value}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                onBlur={field.handleBlur}
                                placeholder="••••••••"
                              />
                            </div>
                          )}
                        />
                      </div>
                    </div>

                    {/* Facebook */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Facebook</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <form.Field
                          name="oauth.facebook.appId"
                          children={(field) => (
                            <div className="space-y-2">
                              <Label htmlFor="facebook-app-id">App ID</Label>
                              <Input
                                id="facebook-app-id"
                                value={field.state.value}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                onBlur={field.handleBlur}
                                placeholder="123456789"
                              />
                            </div>
                          )}
                        />
                        <form.Field
                          name="oauth.facebook.appSecret"
                          children={(field) => (
                            <div className="space-y-2">
                              <Label htmlFor="facebook-app-secret">
                                App Secret
                              </Label>
                              <Input
                                id="facebook-app-secret"
                                type="password"
                                value={field.state.value}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                onBlur={field.handleBlur}
                                placeholder="••••••••"
                              />
                            </div>
                          )}
                        />
                      </div>
                    </div>

                    {/* GitHub */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">GitHub</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <form.Field
                          name="oauth.github.clientId"
                          children={(field) => (
                            <div className="space-y-2">
                              <Label htmlFor="github-client-id">
                                Client ID
                              </Label>
                              <Input
                                id="github-client-id"
                                value={field.state.value}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                onBlur={field.handleBlur}
                                placeholder="Iv1.xxx"
                              />
                            </div>
                          )}
                        />
                        <form.Field
                          name="oauth.github.clientSecret"
                          children={(field) => (
                            <div className="space-y-2">
                              <Label htmlFor="github-client-secret">
                                Client Secret
                              </Label>
                              <Input
                                id="github-client-secret"
                                type="password"
                                value={field.state.value}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                onBlur={field.handleBlur}
                                placeholder="••••••••"
                              />
                            </div>
                          )}
                        />
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            )}

            {/* Step 3: Super Admin */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <h3 className="text-muted-foreground text-sm font-medium">
                  Create Super Admin Account
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <form.Field
                    name="admin.firstName"
                    validators={{
                      onChange: ({ value }) => {
                        const result = firstNameSchema.safeParse(value);
                        return result.success
                          ? undefined
                          : result.error.issues[0]?.message;
                      },
                    }}
                    children={(field) => (
                      <div className="space-y-2">
                        <Label htmlFor="admin-first-name">First Name</Label>
                        <Input
                          id="admin-first-name"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                          placeholder="John"
                        />
                        <FormFieldError
                          errors={field.state.meta.errors as string[]}
                        />
                      </div>
                    )}
                  />
                  <form.Field
                    name="admin.lastName"
                    validators={{
                      onChange: ({ value }) => {
                        const result = lastNameSchema.safeParse(value);
                        return result.success
                          ? undefined
                          : result.error.issues[0]?.message;
                      },
                    }}
                    children={(field) => (
                      <div className="space-y-2">
                        <Label htmlFor="admin-last-name">Last Name</Label>
                        <Input
                          id="admin-last-name"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                          placeholder="Doe"
                        />
                        <FormFieldError
                          errors={field.state.meta.errors as string[]}
                        />
                      </div>
                    )}
                  />
                </div>

                <form.Field
                  name="admin.email"
                  validators={{
                    onChange: ({ value }) => {
                      const result = emailSchema.safeParse(value);
                      return result.success
                        ? undefined
                        : result.error.issues[0]?.message;
                    },
                  }}
                  children={(field) => (
                    <div className="space-y-2">
                      <Label htmlFor="admin-email">Email</Label>
                      <Input
                        id="admin-email"
                        type="email"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        placeholder="admin@example.com"
                      />
                      <FormFieldError
                        errors={field.state.meta.errors as string[]}
                      />
                    </div>
                  )}
                />

                <form.Field
                  name="admin.username"
                  validators={{
                    onChange: ({ value }) => {
                      const result = usernameSchema.safeParse(value);
                      return result.success
                        ? undefined
                        : result.error.issues[0]?.message;
                    },
                  }}
                  children={(field) => (
                    <div className="space-y-2">
                      <Label htmlFor="admin-username">Username</Label>
                      <Input
                        id="admin-username"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        placeholder="admin"
                      />
                      <FormFieldError
                        errors={field.state.meta.errors as string[]}
                      />
                    </div>
                  )}
                />

                <form.Field
                  name="admin.password"
                  validators={{
                    onChange: ({ value }) => {
                      const result = passwordSchema.safeParse(value);
                      return result.success
                        ? undefined
                        : result.error.issues[0]?.message;
                    },
                  }}
                  children={(field) => (
                    <div className="space-y-2">
                      <Label htmlFor="admin-password">Password</Label>
                      <Input
                        id="admin-password"
                        type="password"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        placeholder="••••••••"
                      />
                      <FormFieldError
                        errors={field.state.meta.errors as string[]}
                      />
                      <p className="text-muted-foreground text-xs">
                        Minimum 8 characters required.
                      </p>
                    </div>
                  )}
                />
              </div>
            )}

            {/* Step 4: Preview */}
            {currentStep === 4 && (
              <div className="space-y-3">
                <h3 className="text-muted-foreground text-sm font-medium">
                  Review Configuration
                </h3>

                <div className="space-y-3">
                  {/* Subdomain */}
                  <div className="bg-muted space-y-1 rounded-lg p-3">
                    <h4 className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                      <Globe className="h-4 w-4" />
                      Subdomain
                    </h4>
                    <p className="text-primary font-mono text-sm">
                      https://{config.subdomain}.backend.app
                    </p>
                  </div>

                  {/* Database */}
                  <div className="bg-muted space-y-1 rounded-lg p-3">
                    <h4 className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                      <Database className="h-4 w-4" />
                      Database
                    </h4>
                    <p className="text-sm">
                      <Badge variant="secondary">
                        {config.dbType.toUpperCase()}
                      </Badge>
                    </p>
                  </div>

                  {/* Admin */}
                  <div className="bg-muted space-y-1 rounded-lg p-3">
                    <h4 className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                      <User className="h-4 w-4" />
                      Super Admin
                    </h4>
                    <div className="space-y-1 text-sm">
                      <p>
                        <span className="text-muted-foreground">Name:</span>{" "}
                        {config.admin.firstName} {config.admin.lastName}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Email:</span>{" "}
                        {config.admin.email}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Username:</span>{" "}
                        {config.admin.username}
                      </p>
                    </div>
                  </div>

                  {/* Schemas */}
                  <div className="bg-muted space-y-1 rounded-lg p-3">
                    <h4 className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                      <Database className="h-4 w-4" />
                      Schemas ({schemas.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {schemas.map((s) => (
                        <Badge
                          key={s.schema.name}
                          variant="outline"
                        >
                          {s.schema.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 5: Deploy */}
            {currentStep === 5 && (
              <div className="space-y-4">
                <h3 className="text-muted-foreground text-center text-sm font-medium">
                  {deploymentStep === "complete"
                    ? "Deployment Complete!"
                    : "Deploy Your Backend"}
                </h3>

                {!isDeploying && !deploymentStep && (
                  <div className="flex justify-center">
                    <Button
                      size="lg"
                      onClick={simulateDeployment}
                      className="gap-2"
                    >
                      <Rocket className="h-5 w-5" />
                      Start Deployment
                    </Button>
                  </div>
                )}

                {(isDeploying || deploymentStep) && (
                  <div className="space-y-6">
                    <Progress
                      value={deploymentProgress}
                      className="h-2"
                    />

                    <div className="space-y-3">
                      {DEPLOYMENT_STEPS.map((step, index) => {
                        const currentIndex = DEPLOYMENT_STEPS.findIndex(
                          (s) => s.step === deploymentStep,
                        );
                        const isComplete = index < currentIndex;
                        const isCurrent = step.step === deploymentStep;
                        const isPending = index > currentIndex;

                        return (
                          <div
                            key={step.step}
                            className={cn(
                              "flex items-center gap-3 rounded-lg p-3 transition-colors",
                              isCurrent && "bg-primary/10",
                              isComplete && "text-muted-foreground",
                            )}
                          >
                            {isComplete && (
                              <CheckCircle2 className="text-primary h-5 w-5" />
                            )}
                            {isCurrent && isDeploying && (
                              <Loader2 className="text-primary h-5 w-5 animate-spin" />
                            )}
                            {isCurrent &&
                              !isDeploying &&
                              step.step === "complete" && (
                                <CheckCircle2 className="text-primary h-5 w-5" />
                              )}
                            {isPending && (
                              <Circle className="text-muted-foreground/50 h-5 w-5" />
                            )}
                            <span
                              className={cn(
                                "text-sm",
                                isCurrent && "font-medium",
                                isComplete && "line-through",
                              )}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {deploymentStep === "complete" && (
                      <div className="bg-primary/10 border-primary/20 rounded-lg border p-4">
                        <p className="text-center text-sm">
                          Your API is now available at:{" "}
                          <a
                            href={`https://${config.subdomain}.backend.app`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary font-mono font-medium hover:underline"
                          >
                            https://{config.subdomain}.backend.app
                          </a>
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        <Separator />

        {/* Footer */}
        <div className="flex justify-between pt-4">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 1 || isDeploying}
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          {currentStep < 5 ? (
            <Button
              onClick={handleNext}
              disabled={!canProceed}
            >
              Next
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : deploymentStep === "complete" ? (
            <Button onClick={handleClose}>
              Done
              <Check className="ml-2 h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
};
/* eslint-enable max-lines */
