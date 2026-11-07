/** Profile fields returned by the current /me endpoint. */
export interface UserDto {
  id: string;
  displayName: string;
  username: string | null;
}

export interface UpdateUserDto {
  displayName: string;
}
