import { ChatRoom } from "@/components/ChatRoom";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-zinc-100 via-white to-indigo-100 px-4 py-10 font-sans dark:from-zinc-950 dark:via-zinc-900 dark:to-indigo-950/60">
      <div className="mx-auto w-full max-w-3xl">
        <ChatRoom />
      </div>
    </main>
  );
}
