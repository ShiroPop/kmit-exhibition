import type { Ref } from "react";

/**
 * 평면도(위에서 본 궤도)의 자리. 그림은 홈 캔버스가 이 상자의 가운데에, 상자 폭에 맞춰 그린다.
 */
export function PlanView({ ref }: { ref: Ref<HTMLDivElement> }) {
  return <div ref={ref} className="absolute bottom-11 left-14 size-55 max-tab:hidden" />;
}
