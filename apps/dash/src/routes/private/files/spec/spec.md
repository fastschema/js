Fastschema need a media library like wordpress.

The media library should be able to:

- Upload files
- View files
- Delete files
- Search files
- Filter files
- Sort files
- Paginate files
- View files in a grid or list view
- View files in a modal or a normal page

There should be a page to manage the media library and a modal to view and pick file from the media library.

See apps/dash/src/routes/private/files/spec/modal.html for example of the modal, this is a reference for the design, not the full design. Check if there is any things missing or needs to be improved.

apps/dash/src/routes/private/files/spec/openapi.json is the openapi spec for the media library, includes api for list, upload, delete, search, filter, sort, paginate, view files in a grid or list view, view files in a modal or sidebar.

The component should be created at apps/dash/src/registry/fsui/fsmedia to follow the shadcn registry pattern.

Using shadcn/ui for the components.
