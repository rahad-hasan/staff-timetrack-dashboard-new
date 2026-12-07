/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { Button } from "../ui/button";
// import downloadIcon from '../../assets/header/download.svg'
// import startTimerIcon from '../../assets/header/start_timer_icon.svg'
// import Image from "next/image";
// import {
//     Popover,
//     PopoverTrigger,
// } from "@/components/ui/popover"
import { CirclePlay, Download, Menu } from "lucide-react";
// import StartTimer from "./Header/StartTimer";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import MobileSidebar from "./MobileSidebar";
import DarkMoodToggle from "./Header/DarkMoodToogle";
import ProfileDropDown from "./Header/ProfileDropDown";
import CommandBar from "@/components/Onboarding/CommandBar";
import { useOnboardingStore } from "@/store/onboardingStore";
import { TOUR_ANCHORS } from "@/lib/onboarding/anchors";
import Notification from "./Header/Notification";
import HeaderWorkTime from "./HeaderWorkTime";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loadSocket } from "@/socket/loadSocket";
// import bellIcon from '../../assets/header/bell.svg'

interface HeaderProps {
  /** Today's tracked time ("HH:MM:SS") as of this server render; undefined when that read failed. */
  workTime?: string;
  /** Stamped by the layout on every server render — see HeaderWorkTime. */
  renderedAt: number;
}

const Header = ({ workTime, renderedAt }: HeaderProps) => {
  // const [open, setOpen] = useState(false);
  const [notificationsList, setNotificationsList] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const handleIncomingData = (data: any) => {
      const newList = Array.isArray(data) ? data : data?.data || [];

      setUnreadCount(data ? data?.meta?.total : 0);
      setNotificationsList(newList);
    };
    // The socket client loads after the header has hydrated (see loadSocket).
    // Subscribed as soon as it is there, which is before SocketProvider
    // connects it, so the feed's first event is always received.
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    loadSocket().then(
      ({ socket }) => {
        if (cancelled) return;
        socket.on("notifications", handleIncomingData);
        unsubscribe = () => socket.off("notifications", handleIncomingData);
      },
      // Reported by SocketProvider; the bell simply stays empty.
      () => undefined,
    );
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  // console.log(notificationsList);

  return (
    <div className=" border-b border-borderColor dark:border-darkBorder py-3 lg:py-3.5 2xl:py-5 px-3 lg:px-5 flex items-center justify-between rounded-t-lg dark:bg-darkPrimaryBg">
      <div>
        {/* <Popover open={open} onOpenChange={setOpen} modal>
                    <PopoverTrigger asChild>
                        <Button className=" dark:border-darkBorder dark:hover:bg-darkSecondaryBg" variant={'filter'}><CirclePlay className="text-primary size-5.5 sm:size-5.5" /><span className=" hidden lg:block dark:text-darkTextPrimary">Start Timer</span></Button>
                    </PopoverTrigger>
                    <StartTimer onClose={() => setOpen(false)}></StartTimer>
                </Popover> */}
        <Button
          data-tour={TOUR_ANCHORS.headerTimer}
          className=" dark:border-darkBorder dark:hover:bg-darkSecondaryBg cursor-default"
          variant={"filter"}
        >
          <CirclePlay className="text-primary size-5.5 sm:size-5.5" />
          <HeaderWorkTime duration={workTime} renderedAt={renderedAt} />
        </Button>
      </div>

      <div className=" hidden lg:flex items-center gap-4">
        <CommandBar></CommandBar>
        <div>
          <DarkMoodToggle></DarkMoodToggle>
        </div>
        <div className="border-x-2 border-borderColor dark:border-darkBorder px-3">
          <Notification
            unreadCount={unreadCount}
            notificationsList={notificationsList}
          ></Notification>
        </div>
        <div className="hidden lg:block ">
          {/* <Button className=" dark:border-primary " variant={'outline'}><Image src={downloadIcon} width={0} height={0} className="w-5" alt="download" />Download App</Button> */}
          {/* Heading to the download page is the closest honest signal we have
              that the desktop tracker is being set up — the actual install
              happens outside the browser. */}
          <Link
            href={`/download`}
            onClick={() =>
              void useOnboardingStore
                .getState()
                .completeTask("DESKTOP_APP_DOWNLOADED")
            }
          >
            <Button
              className=" dark:border-primary dark:hover:bg-darkSecondaryBg"
              variant={"outline"}
            >
              <Download className=" text-primary w-8" />
              Download App
            </Button>
          </Link>
        </div>
        <ProfileDropDown></ProfileDropDown>
      </div>

      {/* mobile menu */}
      <div className=" flex items-center gap-4 lg:hidden">
        <div>
          <DarkMoodToggle></DarkMoodToggle>
        </div>

        <div className="">
          {/* Same socket-fed state as the desktop bell — without it the
              mobile bell never showed a badge or a notification. */}
          <Notification
            unreadCount={unreadCount}
            notificationsList={notificationsList}
          ></Notification>
        </div>

        <ProfileDropDown></ProfileDropDown>
        <Sheet>
          {/* A real <button> so screen readers announce it and the keyboard
              can reach it (Tab, then Enter/Space). Radix adds aria-expanded,
              aria-controls and aria-haspopup="dialog"; Escape closes the
              sheet and returns focus here. */}
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open navigation menu"
              className="cursor-pointer rounded-md p-1 -m-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </SheetTrigger>
          <MobileSidebar></MobileSidebar>
        </Sheet>
      </div>
    </div>
  );
};

export default Header;
