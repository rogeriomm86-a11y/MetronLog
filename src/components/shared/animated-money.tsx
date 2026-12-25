import { useEffect, useState } from "react";
import { useSpring } from "framer-motion";

import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/freight/format";

type AnimatedMoneyProps = {
  value: number;
  className?: string;
};

export const AnimatedMoney = ({ value, className }: AnimatedMoneyProps) => {
  const spring = useSpring(value, { stiffness: 150, damping: 24, mass: 0.6 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => spring.on("change", (latest: number) => setDisplay(latest)), [spring]);

  return <span className={cn("num", className)}>{formatBRL(display)}</span>;
};
