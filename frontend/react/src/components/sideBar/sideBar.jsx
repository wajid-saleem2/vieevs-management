// import { useState } from 'react';
// import { Link, useLocation } from 'react-router-dom';

// export default function Sidebar({ onToggle }) {
//     const [isExpanded, setIsExpanded] = useState(true);


//     const handleToggle = () => {
//         const newState = !isExpanded;
//         setIsExpanded(newState);
//         onToggle?.(newState);
//     };

//     const location = useLocation();
    
//     const menuItems = [
//         {
//             title: 'Dashboard',
//             icon: (
//                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
//                 </svg>
//             ),
//             path: '/dashboard'
//         },
//         {
//             title: 'Analytics',
//             icon: (
//                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
//                 </svg>
//             ),
//             path: '/dashboard/analytics'
//         },
//         {
//             title: 'Projects',
//             icon: (
//                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
//                 </svg>
//             ),
//             path: '/dashboard/projects'
//         },
//         {
//             title: 'Tasks',
//             icon: (
//                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
//                 </svg>
//             ),
//             path: '/dashboard/tasks'
//         },
//         {
//             title: 'Messages',
//             icon: (
//                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
//                 </svg>
//             ),
//             path: '/dashboard/messages'
//         },
//         {
//             title: 'Settings',
//             icon: (
//                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
//                 </svg>
//             ),
//             path: '/dashboard/settings'
//         }
//     ];

//     return (
//       <div
//         className={`fixed left-0 top-20 h-[calc(100vh-5rem)] transition-all duration-300 ease-in-out ${
//           isExpanded ? "w-64" : "w-20"
//         } 
//         } border-r rounded-tr-xl`}
//       >
//         <button
//           onClick={handleToggle}
//           className={`absolute -right-3 top-8 rounded-full p-1.5 
//           } border`}
//         >
//           <svg
//             className={`w-4 h-4 transform transition-transform duration-300             } ${isExpanded ? "rotate-180" : ""}`}
//             fill="none"
//             viewBox="0 0 24 24"
//             stroke="currentColor"
//           >
//             <path
//               strokeLinecap="round"
//               strokeLinejoin="round"
//               strokeWidth={2}
//               d={isExpanded ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
//             />
//           </svg>
//         </button>

//         <div className="pt-6 pb-8 overflow-y-auto h-full">
//           <div className="px-4 space-y-4">
//             {menuItems.map((item, index) => (
//               <Link
//                 key={index}
//                 to={item.path}
//                 className={`flex items-center py-3 px-3 rounded-lg transition-all duration-200 ${
//                   isExpanded ? "space-x-3" : "justify-center"
//                 } ${
//                   location.pathname === item.path
                    
//                 }`}
//               >
//                 <div
//                   className={`
//                   } transition-colors ${isExpanded ? "" : "tooltip-trigger"}`}
//                 >
//                   {item.icon}
//                   {!isExpanded && (
//                     <div className="tooltip">
//                       <span
//                         className={`absolute left-16 top-1/2 -translate-y-1/2 px-2 py-1 text-sm rounded opacity-0 group-hover:opacity-100 whitespace-nowrap `}
//                       >
//                         {item.title}
//                       </span>
//                     </div>
//                   )}
//                 </div>
//                 {isExpanded && (
//                   <span
//                     className={`font-medium }`}
//                   >
//                     {item.title}
//                   </span>
//                 )}
//               </Link>
//             ))}
//           </div>
//         </div>
//       </div>
//     );
// }
