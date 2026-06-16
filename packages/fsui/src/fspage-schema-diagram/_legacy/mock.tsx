import type { GenerationResult, SchemaFile, ValidationError } from "./schema";

// Track iteration count for demo purposes
let iterationCount = 0;

export const validSchemas: SchemaFile[] = [
  {
    filename: "users.json",
    schema: {
      name: "user",
      namespace: "users",
      label_field: "name",
      fields: [
        { name: "name", label: "Name", type: "string" },
        { name: "email", label: "Email", type: "string" },
        { name: "avatar", label: "Avatar", type: "string", optional: true },
        {
          name: "profile",
          label: "Profile",
          type: "relation",
          relation: {
            type: "o2o",
            schema: "profile",
            owner: true,
            field: "user",
          },
        },
        {
          name: "posts",
          label: "Posts",
          type: "relation",
          relation: {
            type: "o2m",
            schema: "post",
            owner: true,
            field: "author",
          },
        },
        {
          name: "comments",
          label: "Comments",
          type: "relation",
          relation: {
            type: "o2m",
            schema: "comment",
            owner: true,
            field: "user",
          },
        },
      ],
    },
  },
  {
    filename: "profiles.json",
    schema: {
      name: "profile",
      namespace: "profiles",
      label_field: "bio",
      fields: [
        { name: "bio", label: "Bio", type: "text", optional: true },
        { name: "website", label: "Website", type: "string", optional: true },
        {
          name: "location",
          label: "Location",
          type: "string",
          optional: true,
        },
        {
          name: "user",
          label: "User",
          type: "relation",
          relation: {
            type: "o2o",
            schema: "user",
            field: "profile",
          },
        },
      ],
    },
  },
  {
    filename: "posts.json",
    schema: {
      name: "post",
      namespace: "posts",
      label_field: "title",
      fields: [
        { name: "title", label: "Title", type: "string" },
        { name: "content", label: "Content", type: "text" },
        {
          name: "published",
          label: "Published",
          type: "boolean",
          optional: true,
        },
        { name: "created_at", label: "Created At", type: "datetime" },
        {
          name: "author",
          label: "Author",
          type: "relation",
          relation: {
            type: "m2o",
            schema: "user",
            field: "posts",
          },
        },
        {
          name: "categories",
          label: "Categories",
          type: "relation",
          relation: {
            type: "m2m",
            schema: "category",
            field: "posts",
          },
        },
        {
          name: "comments",
          label: "Comments",
          type: "relation",
          relation: {
            type: "o2m",
            schema: "comment",
            owner: true,
            field: "post",
          },
        },
      ],
    },
  },
  {
    filename: "comments.json",
    schema: {
      name: "comment",
      namespace: "comments",
      label_field: "content",
      fields: [
        { name: "content", label: "Content", type: "text" },
        { name: "created_at", label: "Created At", type: "datetime" },
        {
          name: "user",
          label: "User",
          type: "relation",
          relation: {
            type: "m2o",
            schema: "user",
            field: "comments",
          },
        },
        {
          name: "post",
          label: "Post",
          type: "relation",
          relation: {
            type: "m2o",
            schema: "post",
            field: "comments",
          },
        },
      ],
    },
  },
  {
    filename: "categories.json",
    schema: {
      name: "category",
      namespace: "categories",
      label_field: "name",
      fields: [
        { name: "name", label: "Name", type: "string" },
        {
          name: "description",
          label: "Description",
          type: "text",
          optional: true,
        },
        {
          name: "posts",
          label: "Posts",
          type: "relation",
          relation: {
            type: "m2m",
            schema: "post",
            field: "categories",
          },
        },
      ],
    },
  },
];

export const resetIterationCount = () => {
  iterationCount = 0;
};

export const generateSchema = async (
  _prompt: string,
): Promise<GenerationResult> => {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 1500));

  iterationCount++;

  // First iteration: return invalid schema with errors
  if (iterationCount === 1) {
    const invalidSchemas: SchemaFile[] = [
      {
        filename: "users.json",
        schema: {
          name: "user",
          namespace: "users",
          label_field: "name",
          fields: [
            { name: "name", label: "Name", type: "string" },
            { name: "email", label: "Email", type: "string" },
            // Missing relation to posts
          ],
        },
      },
      {
        filename: "posts.json",
        schema: {
          name: "post",
          namespace: "posts",
          label_field: "title",
          fields: [
            { name: "title", label: "Title", type: "string" },
            { name: "content", label: "Content", type: "text" },
            // Missing author relation
            // Missing category relation
          ],
        },
      },
      {
        filename: "comments.json",
        schema: {
          name: "comment",
          namespace: "comments",
          label_field: "content",
          fields: [
            { name: "content", label: "Content", type: "text" },
            // Missing user and post relations
          ],
        },
      },
      {
        filename: "categories.json",
        schema: {
          name: "category",
          namespace: "categories",
          label_field: "name",
          fields: [{ name: "name", label: "Name", type: "string" }],
        },
      },
    ];

    const errors: ValidationError[] = [
      {
        file: "users.json",
        message:
          "Missing relationship to posts. Users should have a one-to-many relationship with posts.",
      },
      {
        file: "posts.json",
        field: "author",
        message:
          "Missing author field. Posts should reference the user who created them.",
      },
      {
        file: "posts.json",
        field: "category",
        message:
          "Missing category relationship. Each post should belong to a category.",
      },
      {
        file: "comments.json",
        message:
          "Missing relationships. Comments need references to both user and post.",
      },
    ];

    return {
      success: false,
      schemas: invalidSchemas,
      errors,
      message:
        "Schema validation failed. The generated schema is missing required relationships between entities.",
    };
  }

  // Second iteration: return valid schema

  return {
    success: true,
    schemas: validSchemas,
    message: "Schema generated and validated successfully!",
  };
};

export const validateSchema = async (
  schemas: SchemaFile[],
): Promise<GenerationResult> => {
  await new Promise((resolve) => setTimeout(resolve, 800));

  const errors: ValidationError[] = [];

  // Validate each schema
  for (const file of schemas) {
    const schema = file.schema;

    if (!schema.name || schema.name.trim() === "") {
      errors.push({ file: file.filename, message: "Schema name is required" });
    }

    if (!schema.namespace || schema.namespace.trim() === "") {
      errors.push({
        file: file.filename,
        message: "Schema namespace is required",
      });
    }

    if (!schema.fields || schema.fields.length === 0) {
      errors.push({
        file: file.filename,
        message: "Schema must have at least one field",
      });
    }

    for (const field of schema.fields) {
      if (!field.name || field.name.trim() === "") {
        errors.push({
          file: file.filename,
          field: field.name,
          message: "Field name is required",
        });
      }

      if (field.type === "relation" && !field.relation) {
        errors.push({
          file: file.filename,
          field: field.name,
          message: "Relation field must have relation configuration",
        });
      }

      if (field.relation) {
        const targetSchema = schemas.find(
          (s) => s.schema.name === field.relation?.schema,
        );
        if (!targetSchema) {
          errors.push({
            file: file.filename,
            field: field.name,
            message: `Referenced schema "${field.relation.schema}" not found`,
          });
        }
      }
    }
  }

  if (errors.length > 0) {
    return {
      success: false,
      schemas,
      errors,
      message: "Schema validation failed",
    };
  }

  return {
    success: true,
    schemas,
    message: "Schema is valid!",
  };
};
