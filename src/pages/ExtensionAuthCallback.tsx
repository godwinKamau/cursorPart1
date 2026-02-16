import { useUser } from "@clerk/clerk-react";
import { useParams } from "react-router-dom";
import { useEffect } from "react";

/**
 * Handles OAuth redirect callback for the Chrome extension.
 * Clerk only accepts https/http redirect URLs, so we use this web app page
 * as the redirect target. Session syncs to the extension via syncHost.
 * ext_id is in the path (/auth/extension-callback/:extId) to survive Clerk's redirect.
 */
export default function ExtensionAuthCallback() {
  const { extId } = useParams<{ extId: string }>();
  const { isSignedIn, isLoaded } = useUser();

  // #region agent log
  useEffect(() => {
    const href = window.location.href;
    const search = window.location.search;
    const hash = window.location.hash;
    fetch('http://127.0.0.1:7242/ingest/9b0f467d-1906-433f-ba31-24599066a927',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ExtensionAuthCallback.tsx',message:'Callback page loaded',data:{href,search,hash,extId,isLoaded,isSignedIn,showingInvalid:!extId},timestamp:Date.now(),hypothesisId:'h1',runId:'post-fix'})}).catch(()=>{});
  }, [extId, isLoaded, isSignedIn]);
  // #endregion

  if (!extId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-lg shadow">
          <h2 className="text-lg font-semibold text-gray-800 mb-2">
            Invalid callback
          </h2>
          <p className="text-gray-600">
            Missing extension ID. Please sign in from the extension.
          </p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-lg shadow">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4" />
          <p className="text-gray-600">Completing sign in...</p>
        </div>
      </div>
    );
  }

  if (isSignedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-lg shadow">
          <h2 className="text-lg font-semibold text-gray-800 mb-2">
            Sign in successful!
          </h2>
          <p className="text-gray-600">
            Close this tab and click the extension icon to view your tickets.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center p-8 bg-white rounded-lg shadow">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4" />
        <p className="text-gray-600">Completing sign in...</p>
      </div>
    </div>
  );
}
