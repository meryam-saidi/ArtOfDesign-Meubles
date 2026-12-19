// The admin as the API returns it (AdminDto.cs in the backend)
export interface AdminDto {
  id: number;
  email: string;
  userName?: string | null;
}
