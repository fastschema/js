import { rootRoute } from "./_root";
import { privateRoute } from "./private/_private";
import { aboutRoute } from "./private/about";
import { agentRoute } from "./private/agent/_agent";
import { agentIndexRoute } from "./private/agent/index";
import { contentRoute } from "./private/content";
import { contentCreateRoute } from "./private/content/create";
import { contentEditRoute } from "./private/content/edit";
import { contentListRoute } from "./private/content/list";
import { filesRoute } from "./private/files";
import { filesListRoute } from "./private/files/list";
import { indexRoute } from "./private/index/index";
import { rolesRoute } from "./private/roles";
import { rolesCreateRoute } from "./private/roles/create";
import { rolesEditRoute } from "./private/roles/edit";
import { rolesListRoute } from "./private/roles/list";
import { schemasRoute } from "./private/schemas";
import { schemaCreateRoute } from "./private/schemas/create";
import { schemasDiagramRoute } from "./private/schemas/diagram";
import { schemaEditRoute } from "./private/schemas/edit";
import { schemasListRoute } from "./private/schemas/list";
import { usersRoute } from "./private/users";
import { usersCreateRoute } from "./private/users/create";
import { usersEditRoute } from "./private/users/edit";
import { usersListRoute } from "./private/users/list";
import { publicRoute } from "./public/_public";
import { loginRoute } from "./public/login";

export const routeTree = rootRoute.addChildren([
  privateRoute.addChildren([
    indexRoute,
    aboutRoute,
    contentRoute.addChildren([
      contentListRoute,
      contentCreateRoute,
      contentEditRoute,
    ]),
    schemasRoute.addChildren([
      schemasListRoute,
      schemaCreateRoute,
      schemaEditRoute,
      schemasDiagramRoute,
    ]),
    filesRoute.addChildren([filesListRoute]),
    rolesRoute.addChildren([rolesListRoute, rolesCreateRoute, rolesEditRoute]),
    usersRoute.addChildren([usersListRoute, usersCreateRoute, usersEditRoute]),
  ]),
  agentRoute.addChildren([agentIndexRoute]),
  publicRoute.addChildren([loginRoute]),
]);
