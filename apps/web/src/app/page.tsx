import { redirect } from 'next/navigation';

// Root / → dashboard home (middleware handles auth redirect)
export default function RootPage() {
  redirect('/dashboard');
}
