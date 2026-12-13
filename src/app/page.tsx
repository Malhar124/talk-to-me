import { Welcome } from "@/components/Welcome";
import { PersonaList } from "@/components/PersonaList";

export default function HomePage() {
  return (
    <Welcome>
      <PersonaList />
    </Welcome>
  );
}
