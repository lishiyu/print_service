import { describe, expect, test } from "vitest";

import {
  parseLpstatDevices,
  parseLpstatDefault,
  parseLpstatNames,
  parseSystemProfilerPrinters,
  parseWindowsPrinters
} from "../../src/native_host/printer_gateway";

describe("printer gateway parsing", () => {
  test("parses lpstat printer names", () => {
    expect(parseLpstatNames("Office\nBrother HL-L2350DW\n")).toEqual([
      "Office",
      "Brother HL-L2350DW"
    ]);
  });

  test("parses lpstat default printer in english", () => {
    expect(
      parseLpstatDefault("system default destination: Brother HL-L2350DW\n")
    ).toBe("Brother HL-L2350DW");
  });

  test("parses lpstat default printer in chinese", () => {
    expect(parseLpstatDefault("系统默认目的位置: Canon-01\n")).toBe("Canon-01");
  });

  test("parses lpstat device lines in chinese", () => {
    expect(
      parseLpstatDevices(
        "用于Brother_DCP_1618W的设备：dnssd://Brother%20DCP-1618W._pdl-datastream._tcp.local./?bidi\n"
      )
    ).toEqual([
      {
        name: "Brother_DCP_1618W",
        uri: "dnssd://Brother%20DCP-1618W._pdl-datastream._tcp.local./?bidi"
      }
    ]);
  });

  test("parses system profiler printers", () => {
    expect(
      parseSystemProfilerPrinters(
        JSON.stringify({
          SPPrintersDataType: [
            {
              _name: "家里",
              default: "no",
              ppd: "Brother DCP-1618W CUPS",
              status: "idle",
              uri: "dnssd://Brother%20DCP-1618W._pdl-datastream._tcp.local./?bidi"
            }
          ]
        })
      )
    ).toEqual([
      {
        displayName: "家里",
        driverName: "Brother DCP-1618W CUPS",
        isDefault: false,
        name: "家里",
        systemName: "idle",
        uri: "dnssd://Brother%20DCP-1618W._pdl-datastream._tcp.local./?bidi"
      }
    ]);
  });

  test("parses windows printer json output", () => {
    expect(
      parseWindowsPrinters(
        JSON.stringify([
          {
            Default: false,
            DriverName: "Microsoft Print to PDF",
            Name: "PDF",
            PortName: "PORTPROMPT:"
          },
          {
            Default: true,
            DriverName: "Brother",
            Name: "Office",
            PortName: "USB001"
          }
        ])
      )
    ).toEqual([
      {
        driverName: "Brother",
        isDefault: true,
        name: "Office",
        systemName: "USB001"
      },
      {
        driverName: "Microsoft Print to PDF",
        isDefault: false,
        name: "PDF",
        systemName: "PORTPROMPT:"
      }
    ]);
  });
});
