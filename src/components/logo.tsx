import Image from "next/image";

export function Logo() {
  return <Image src="/alipato-logo.png" alt="Alipato" width={1200} height={445}
    className="h-auto w-32 mix-blend-multiply" />;
}
