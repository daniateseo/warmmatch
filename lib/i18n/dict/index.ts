import common from "./common";
import landing from "./landing";
import form from "./form";
import room from "./room";
import score from "./score";
import spark from "./spark";
import network from "./network";
import live from "./live";
import organizer from "./organizer";

/** One file per namespace so each module owns its own strings. */
export const DICTS = { common, landing, form, room, score, spark, network, live, organizer };
export type Namespace = keyof typeof DICTS;
