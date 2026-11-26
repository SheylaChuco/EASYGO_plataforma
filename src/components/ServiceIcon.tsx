import { BookOpen, Coffee, Utensils, Bath, FlaskConical, ClipboardList, School, type LucideProps } from "lucide-react";

const MAP = {
  biblioteca: BookOpen,
  cafeteria: Coffee,
  comedor: Utensils,
  banos: Bath,
  laboratorio: FlaskConical,
  secretaria: ClipboardList,
  aula: School,
} as const;

export default function ServiceIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = (MAP as Record<string, typeof School>)[name] ?? School;
  return <Icon {...props} />;
}
