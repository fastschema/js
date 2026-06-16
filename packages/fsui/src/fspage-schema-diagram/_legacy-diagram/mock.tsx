import type { SchemaFile } from "./schema";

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
