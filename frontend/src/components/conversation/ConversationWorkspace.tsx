// "use client";

// import { useState } from "react";

// import ConversationSidebar from "./ConversationSidebar";
// import ConversationPanel from "./ConversationPanel";
// import AuthModal from "@/components/auth/AuthModal";

// export default function ConversationWorkspace() {
//   const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

//   return (
//     <>
//       <div className="flex h-[calc(100dvh-64px)] min-h-[500px] overflow-hidden bg-white">
//         <div className="hidden w-80 shrink-0 md:block">
//           <ConversationSidebar
//             onLoginClick={() => setIsAuthModalOpen(true)}
//           />
//         </div>

//         <main className="min-w-0 flex-1">
//           <ConversationPanel />
//         </main>
//       </div>

//       <AuthModal
//         isOpen={isAuthModalOpen}
//         onClose={() => setIsAuthModalOpen(false)}
//         initialMode="login"
//       />
//     </>
//   );
// }
