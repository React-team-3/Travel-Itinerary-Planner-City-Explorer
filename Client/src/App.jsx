import {trText, useLocale} from "./i18n/locale.js";
import {LanguageSwitch} from "./i18n/react.jsx";
import {lazy,Suspense} from 'react';
import {createBrowserRouter,RouterProvider,Link,Navigate} from 'react-router-dom';
import {AuthProvider,Welcome,AuthPage,Shell,Profile,Notifications} from './connected/shell';
import './connected/theme.css';
import './connected/refined.css';
import './i18n/rtl.css';
const GlobalSearch=lazy(()=>import('./pages/GlobalSearch/GlobalSearch'));
const TripIntelligence=lazy(()=>import('./pages/TripIntelligence/TripIntelligence'));
const GlobalJourney=lazy(()=>import('./pages/GlobalJourney/GlobalJourney'));
const GlobalJourneyDetails=lazy(()=>import('./pages/GlobalJourney/GlobalJourney').then(module=>({default:module.GlobalJourneyDetails})));
const TravelWorkspace=lazy(()=>import('./pages/TravelWorkspace/TravelWorkspace'));
const TripMap=lazy(()=>import('./pages/TripMap/TripMap'));
const MyTrips=lazy(()=>import('./connected/travel').then(module=>({default:module.MyTrips})));
const EditTrip=lazy(()=>import('./connected/travel').then(module=>({default:module.EditTrip})));
const TripDetails=lazy(()=>import('./connected/travel').then(module=>({default:module.TripDetails})));
const Planner=lazy(()=>import('./connected/travel').then(module=>({default:module.Planner})));
const Itinerary=lazy(()=>import('./connected/travel').then(module=>({default:module.Itinerary})));
const Budget=lazy(()=>import('./connected/travel').then(module=>({default:module.Budget})));
const Discover=lazy(()=>import('./connected/discover').then(module=>({default:module.Discover})));
const DestinationDetails=lazy(()=>import('./connected/discover').then(module=>({default:module.DestinationDetails})));
const Compare=lazy(()=>import('./connected/discover').then(module=>({default:module.Compare})));
const Weather=lazy(()=>import('./connected/discover').then(module=>({default:module.Weather})));
const Dashboard=lazy(()=>import('./connected/overview').then(module=>({default:module.Dashboard})));
function PageLoader({children}){useLocale();return <Suspense fallback={<div className="tc-panel" role="status">{trText('Loading…')}</div>}>{children}</Suspense>;}
function NotFound(){useLocale();return <main className="tc-panel"><LanguageSwitch/><h1>{""+trText("Page not found")+""}</h1><Link to="/">{""+trText("Back home")+""}</Link></main>}
const router=createBrowserRouter([{path:'/',element:<Welcome/>},{path:'/login',element:<AuthPage key="login" mode="login"/>},{path:'/register',element:<AuthPage key="register" mode="register"/>},{path:'/forgot-password',element:<AuthPage key="forgot" mode="forgot"/>},{element:<Shell/>,children:[{path:'/dashboard',element:<PageLoader><Dashboard/></PageLoader>},{path:'/journey',element:<PageLoader><GlobalJourney/></PageLoader>},{path:'/journey/:id',element:<PageLoader><GlobalJourneyDetails/></PageLoader>},{path:'/workspace',element:<PageLoader><TravelWorkspace/></PageLoader>},{path:'/intelligence',element:<PageLoader><TripIntelligence/></PageLoader>},{path:'/search',element:<PageLoader><GlobalSearch/></PageLoader>},{path:'/profile',element:<Profile/>},{path:'/profile/edit',element:<Profile edit/>},{path:'/notifications',element:<Notifications/>},{path:'/ai-generator',element:<PageLoader><Planner/></PageLoader>},{path:'/ai-generator/plan',element:<Navigate to="/ai-generator" replace/>},{path:'/ai-generator/confirm',element:<Navigate to="/ai-generator" replace/>},{path:'/trips',element:<PageLoader><MyTrips/></PageLoader>},{path:'/trips/create',element:<PageLoader><EditTrip/></PageLoader>},{path:'/trips/:id',element:<PageLoader><TripDetails/></PageLoader>},{path:'/trips/:id/edit',element:<PageLoader><EditTrip edit/></PageLoader>},{path:'/itinerary',element:<PageLoader><Itinerary/></PageLoader>},{path:'/destinations',element:<PageLoader><Discover/></PageLoader>},{path:'/destinations/:id',element:<PageLoader><DestinationDetails/></PageLoader>},{path:'/compare',element:<PageLoader><Compare/></PageLoader>},{path:'/favorites',element:<PageLoader><Discover saved/></PageLoader>},{path:'/map',element:<PageLoader><TripMap/></PageLoader>},{path:'/weather',element:<PageLoader><Weather/></PageLoader>},{path:'/budget',element:<PageLoader><Budget/></PageLoader>},{path:'/expenses',element:<PageLoader><Budget expenses/></PageLoader>}]},{path:'*',element:<NotFound/>}]);
export default function App(){useLocale();return <AuthProvider><RouterProvider router={router}/></AuthProvider>;}
