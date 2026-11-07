# Ambangeg shared types

Type-only API contracts shared by the web frontend and Lambda backend. Import
with `import type` using a relative path into `shared/src/dto/`; imports disappear
at build time, so no runtime package installation or separate build is required.
Never import Prisma, AWS SDKs, credentials, or backend implementation here.

`ClimbDto`, climb request/list/pin types, `UserDto`, `UpdateUserDto`, and
`PutClimbPhotoDto` match the existing account API. Ownership is derived from
verified Cognito claims, and requests never accept a user ID. Calendar dates use
`climbedOn`/`finishedOn` as YYYY-MM-DD; timestamps are ISO strings. The API keeps
photos in private S3 and returns temporary URL strings in `ClimbDto.photos`.

Mountain, card, summary, photo-metadata and bag-tag views are proposed contracts
for future features, not implemented endpoints. They do not imply new database
columns, public sharing, multiple-photo support, or persisted bag tags.

Validate all contracts from `backend/` with:

```sh
node node_modules/typescript/bin/tsc --project ../shared/tsconfig.json
```

Frontend builds and backend type checks also check the contracts they consume.
