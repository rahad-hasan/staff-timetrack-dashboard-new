import { ISearchParamsProps } from "@/types/type";
// import Subscription from "@/components/Settings/Subscription";
import { getCompanyInfo } from "@/actions/settings/action";
import { getDecodedUser } from "@/utils/decodedLogInUser";
import { ALL_ROLES, hasRole } from "@/lib/roles";
import {
    AppIntegrationsTab,
    ChangePasswordTab,
    ConfigurationTab,
    ProfileTab,
    SlackConnectedAppsPanel,
    ZapierConnectedAppsPanel,
} from "./SettingsTabPanels";

/** The only tab that renders company data — so the only one that reads it. */
const CompanyConfiguration = async () => {
    const result = await getCompanyInfo();
    return <ConfigurationTab data={result?.data}></ConfigurationTab>;
};

const AdminAppIntegrations = async ({ app }: { app?: string }) => {
    const currentUser = await getDecodedUser();
    if (currentUser?.role !== "admin") return null;
    return <AppIntegrationsTab app={app} viewerId={currentUser.id}></AppIntegrationsTab>;
};

/**
 * Member-facing Zapier surface: every Zapier role (all five dashboard roles)
 * may create keys (zapier spec §7.4), so this gates on the role being one of
 * them, never on admin. Same cached session read as the tab gate above.
 */
const ZapierConnectedApps = async () => {
    const currentUser = await getDecodedUser();
    const role = currentUser?.role;
    if (!role || !hasRole(ALL_ROLES, role)) return null;
    return <ZapierConnectedAppsPanel role={role}></ZapierConnectedAppsPanel>;
};

const SettingServer = async ({ searchParams }: ISearchParamsProps) => {
    const params = await searchParams
    const activeTab = params.tab ?? "Profile";

    return (
        <div>
            {
                activeTab === "Profile" &&
                <>
                    <ProfileTab></ProfileTab>
                    {/* member-facing Slack surface — every role, incl. employee */}
                    <SlackConnectedAppsPanel></SlackConnectedAppsPanel>
                    {/* and Zapier's, under the same "Connected apps" heading */}
                    <ZapierConnectedApps></ZapierConnectedApps>
                </>
            }
            {
                activeTab === "Configuration" &&
                <CompanyConfiguration></CompanyConfiguration>
            }
            {
                activeTab === "App Integrations" &&
                <AdminAppIntegrations app={typeof params.app === "string" ? params.app : undefined}></AdminAppIntegrations>
            }
            {
                activeTab === "Change Password" &&
                <ChangePasswordTab></ChangePasswordTab>
            }
            {/* {
                activeTab === "Subscription Management" &&
                <Subscription></Subscription>
            } */}
            {/* {
                activeTab === "Subscription Management" &&
                <SubscriptionSkeleton></SubscriptionSkeleton>
            } */}
        </div>
    );
};

export default SettingServer;
