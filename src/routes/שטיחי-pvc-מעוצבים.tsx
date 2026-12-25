import { createFileRoute, redirect } from "@tanstack/react-router";

import { encodeTarget, keepSearch } from "@/components/solodoor/content/old-site";

// The old site had a landing page for the PVC rugs (solodoor.co.il/שטיחי-pvc-מעוצבים/); the rugs now live in the shop.
export const Route = createFileRoute("/שטיחי-pvc-מעוצבים")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: encodeTarget(keepSearch("/חנות?cat=pvc_rug", location.searchStr)), statusCode: 301 });
  },
});
