/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  X,
  Download,
  ZoomOut,
  ZoomIn,
  Fullscreen,
  MousePointer2,
  Keyboard,
  ShieldAlert,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ScreenshotImage from "./ScreenshotImage";
import { LiveViewerNote } from "./LiveScreenshotMark";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { motion } from "framer-motion";
import { TTimelineDetail } from "@/types/type";

const getSrc = (item: any) => {
  if (typeof item === "string") return item;
  return item;
};

const ScreenShortsModal = ({
  screenShorts,
  modalOpen,
  setModalOpen,
  selectedImage,
}: {
  screenShorts: TTimelineDetail[];
  modalOpen: any;
  setModalOpen: any;
  selectedImage?: TTimelineDetail;
}) => {
  const initialIndex = screenShorts.findIndex(
    (image) => image.id === selectedImage?.id,
  );
  const startIdx = initialIndex !== -1 ? initialIndex : 0;

  const [activeIndex, setActiveIndex] = useState(startIdx);
  const [zoom, setZoom] = useState(1);
  const [api, setApi] = useState<CarouselApi>();
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (modalOpen) {
      setActiveIndex(startIdx);
      api?.scrollTo(startIdx, true);
    }
  }, [modalOpen, startIdx, api]);

  useEffect(() => {
    if (!modalOpen || !api) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      const isTypingTarget =
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        target?.isContentEditable;

      if (isTypingTarget) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        api.scrollPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        api.scrollNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalOpen, api]);

  // Synchronize Carousel state with activeIndex
  useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      setActiveIndex(api.selectedScrollSnap());
    };

    api.on("select", onSelect);
    api.on("reInit", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  // Calculate which thumbnails to show (sliding window of 4)
  let start = activeIndex - 1;
  if (start < 0) start = 0;
  if (start > screenShorts.length - 4)
    start = Math.max(0, screenShorts.length - 4);
  const visibleThumbs = screenShorts.slice(start, start + 4);

  const toggleFullscreen = () => {
    if (!modalRef.current) return;
    if (!document.fullscreenElement) {
      modalRef.current.requestFullscreen().catch(console.error);
    } else {
      document.exitFullscreen();
    }
  };

  const handleDownload = () => {
    const currentItem = screenShorts[activeIndex];
    const src =
      typeof currentItem?.image === "string"
        ? currentItem.image
        : (currentItem?.image as any)?.src;

    if (!src) return;

    const link = document.createElement("a");
    link.href = src;
    // The capture pipeline writes JPEG, not PNG. The wrong extension made the
    // OS mislabel the file and some viewers refuse to preview it.
    link.download = `screenshot-${activeIndex + 1}.jpg`;
    link.click();
  };

  if (!modalOpen) return null;

  return (
    <motion.div
      ref={modalRef}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.5 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="fixed inset-0 z-50 bg-black/90 flex flex-col justify-center items-start xl:items-center"
    >
      <div className="absolute top-5 right-5 flex gap-5 z-50">
        <ZoomOut
          onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
          className="text-white cursor-pointer h-8"
        />
        <ZoomIn
          onClick={() => setZoom((z) => Math.min(1.25, z + 0.25))}
          className="text-white cursor-pointer h-8"
        />
        <Fullscreen
          onClick={toggleFullscreen}
          className="text-white cursor-pointer h-8"
        />
        <Download
          onClick={handleDownload}
          className="text-white cursor-pointer h-8"
        />
        <X
          onClick={() => setModalOpen(false)}
          className="text-white cursor-pointer h-8"
        />
      </div>

      <div className="w-full h-full mt-20 lg:mt-10 sm:px-1">
        <Carousel
          opts={{ loop: true, align: "center" }}
          setApi={(inst) => {
            if (!inst) return;
            setApi(inst);
            inst.on("select", () => {
              setActiveIndex(inst.selectedScrollSnap());
            });
          }}
        >
          <CarouselContent className=" h-full">
            {screenShorts?.map((item: TTimelineDetail, index: number) => (
              <CarouselItem
                key={index}
                className="flex items-start justify-center relative"
              >
                <ScreenshotImage
                  src={getSrc(item?.image)}
                  width={1600}
                  height={900}
                  // The capture pipeline already produced the final artifact:
                  // the desktop app renders each screenshot at a fixed target
                  // width and encodes it once. Running that through Next's
                  // optimizer re-encodes it to WebP at the default quality 75 —
                  // a second lossy pass at LOWER quality than the first, which
                  // spends its bit budget preserving the first pass's artifacts
                  // instead of the text these screenshots exist to show.
                  // Nothing is gained in exchange: at the widest layout
                  // (78vh, 16:9) and max zoom (1.25) the image renders around
                  // 1.5k CSS px, so the original is never upscaled either.
                  unoptimized
                  alt={`screenshot-${index}`}
                  className=" h-[30vh] md:h-[40vh] lg:h-[50vh] xl:h-[60vh] 2xl:h-[78vh] object-contain"
                  fallbackClassName="relative w-[85vw] max-w-[1200px] h-[30vh] md:h-[40vh] lg:h-[50vh] xl:h-[60vh] 2xl:h-[78vh] rounded-lg"
                  style={{
                    transform: `scale(${zoom})`,
                    transition: "0.25s ease",
                  }}
                />
              </CarouselItem>
            ))}
          </CarouselContent>

          <div className="hidden sm:block">
            <CarouselPrevious className="left-0" />
            <CarouselNext className="right-0" />
          </div>
        </Carousel>
        <div className="w-full hidden sm:flex flex-wrap justify-center gap-3 px-5 mt-10 mb-5">
          {visibleThumbs?.map((item) => {
            // Correct index identification
            const realIndex = screenShorts.indexOf(item);

            return (
              <motion.div
                layout
                key={`thumb-${realIndex}`}
                onClick={() => api?.scrollTo(realIndex)}
                className={`cursor-pointer rounded-md overflow-hidden border-2 transition-all duration-200 
                ${realIndex === activeIndex ? "border-primary scale-110 z-10" : "border-transparent opacity-50 hover:opacity-100"}`}
              >
                <ScreenshotImage
                  src={getSrc(item?.image)}
                  width={120}
                  height={80}
                  alt={`thumb-${realIndex}`}
                  className="rounded-sm object-cover w-[100px] md:w-[130px] h-[60px] md:h-[80px]"
                  fallbackClassName="relative w-[100px] md:w-[130px] h-[60px] md:h-[80px]"
                />
              </motion.div>
            );
          })}
        </div>
      </div>
      <div className=" w-full flex justify-center items-center">
        <div className="lg:absolute lg:bottom-4 lg:left-6 min-w-[280px] bg-black/80 backdrop-blur-2xl border border-white/20 rounded-xl text-white shadow-[0_20px_50px_rgba(0,0,0,0.5)] pointer-events-none p-0 overflow-hidden">
          {screenShorts[activeIndex]?.corrupted &&
            screenShorts[activeIndex]?.corrupted !== "NONE" && (
              <div
                className={`flex items-center gap-2 px-4 py-2 border-b border-white/10 ${screenShorts[activeIndex]?.anomaly?.severity === "high" ? "bg-red-500/20 text-red-400" : "bg-yellow-500/20 text-yellow-400"}`}
              >
                <ShieldAlert size={16} className="animate-pulse" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest leading-none">
                    {screenShorts[activeIndex]?.anomaly?.type ||
                      screenShorts[activeIndex]?.corrupted}{" "}
                    Detected
                  </span>
                  {screenShorts[activeIndex]?.anomaly?.reason && (
                    <span className="text-[12px] opacity-80">
                      {screenShorts[activeIndex]?.anomaly.reason}
                    </span>
                  )}
                </div>
              </div>
            )}

          <LiveViewerNote live={screenShorts[activeIndex]?.live} />

          <div className="p-4">
            <div className="flex justify-between items-start mb-3">
              <div className="max-w-[160px]">
                <h3 className="font-bold text-base ">
                  {screenShorts[activeIndex]?.project_name}
                </h3>
                <p className="text-xs text-primary font-medium mt-0.5 ">
                  {screenShorts[activeIndex]?.task_name || "No Task Assigned"}
                </p>
              </div>
              <span className="text-[13px] bg-white/10 px-2 py-0.5 rounded border border-white/5">
                {screenShorts[activeIndex]?.format_time
                  ? screenShorts[activeIndex]?.format_time
                  : "--:--"}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[11px] mb-1 uppercase tracking-wider text-white/50 font-semibold">
                  <span>Efficiency Score</span>
                  <span className="text-white">
                    {screenShorts[activeIndex]?.score}%
                  </span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full">
                  <div
                    className="h-full bg-primary rounded-full shadow-[0_0_8px_rgba(var(--primary-rgb),0.6)]"
                    style={{ width: `${screenShorts[activeIndex]?.score}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center justify-between bg-white/5 border border-white/5 p-2 rounded-lg">
                  <div className="flex items-center gap-2 text-white/60">
                    <MousePointer2 size={12} />
                    <span className="text-[10px] uppercase font-bold">
                      Mouse
                    </span>
                  </div>
                  <span className="text-xs font-bold">
                    {screenShorts[activeIndex]?.mouse_activity}%
                  </span>
                </div>
                <div className="flex items-center justify-between bg-white/5 border border-white/5 p-2 rounded-lg">
                  <div className="flex items-center gap-2 text-white/60">
                    <Keyboard size={12} />
                    <span className="text-[10px] uppercase font-bold">
                      Keys
                    </span>
                  </div>
                  <span className="text-xs font-bold">
                    {screenShorts[activeIndex]?.keyboard_activity}%
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-between opacity-50">
              {/* <span className="text-[10px] border-white/70">Screen: {screenShorts[activeIndex]?.display_name === "display1" ? "Display One" : "Display Two"}</span> */}
              <span className="text-[10px] border-white/70">
                Screen: Display 0
                {screenShorts[activeIndex]?.display_name.slice(7)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ScreenShortsModal;
