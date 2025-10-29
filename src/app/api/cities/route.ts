import { NextResponse } from "next/server";

interface RailwayStation {
    value: string;
    code: string;
    state?: string;
}

interface StationObject {
    name?: string;
    station_name?: string;
    value?: string;
    [key: string]: unknown;
}

type StationData = string | StationObject;

// Кэшируем данные чтобы не загружать каждый раз
let stationsCache: RailwayStation[] | null = null;
let lastFetchTime: number = 0;
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 часа

interface GitHubStationData {
    [code: string]: StationData;
}

async function getAllStations(): Promise<RailwayStation[]> {
    // Возвращаем кэшированные данные если они еще актуальны
    if (stationsCache && Date.now() - lastFetchTime < CACHE_DURATION) {
        return stationsCache;
    }

    try {
        const response = await fetch(
            'https://raw.githubusercontent.com/vstflugel/indian-railway-dataset/main/list_of_stations.json',
            {
                headers: {
                    'Accept': 'application/json',
                    'Cache-Control': 'max-age=3600'
                },
                next: { revalidate: 3600 }
            }
        );

        if (!response.ok) {
            throw new Error(`Failed to fetch stations: ${response.status}`);
        }

        const data: GitHubStationData = await response.json();

        // Преобразуем данные в нужный формат
        stationsCache = Object.entries(data).map(([code, nameOrObject]) => {
            let stationName: string;

            if (typeof nameOrObject === 'string') {
                stationName = nameOrObject;
            } else if (nameOrObject && typeof nameOrObject === 'object') {
                stationName = nameOrObject.name || nameOrObject.station_name || nameOrObject.value || code;
            } else {
                stationName = code;
            }

            return {
                value: String(stationName).trim(),
                code: String(code).trim(),
            };
        }).filter(station =>
            station.value && station.code &&
            station.value !== 'undefined' && station.code !== 'undefined'
        );

        lastFetchTime = Date.now();
        console.log(`Loaded ${stationsCache.length} stations from GitHub`);
        return stationsCache;
    } catch (error) {
        console.error('Error fetching stations from GitHub:', error);

        if (stationsCache) {
            return stationsCache;
        }

        return getFallbackStations();
    }
}

function isPopularStation(station: RailwayStation): boolean {
    const popularCodes = [
        'NDLS', 'BCT', 'MAS', 'KOAA', 'SBC', 'HYB', 'ADI', 'PUNE',
        'JP', 'LKO', 'CNB', 'BSB', 'HWH', 'MMCT', 'CSTM',
        'SC', 'NGP', 'PNBE', 'GHY', 'TVC'
    ];
    return popularCodes.includes(station.code);
}

function getFallbackStations(): RailwayStation[] {
    return [
        { value: "NEW DELHI", code: "NDLS" },
        { value: "MUMBAI CENTRAL", code: "BCT" },
        { value: "CHENNAI CENTRAL", code: "MAS" },
        { value: "KOLKATA", code: "KOAA" },
        { value: "BANGALORE CITY JUNCTION", code: "SBC" },
        { value: "HYDERABAD DECCAN", code: "HYB" },
        { value: "AHMEDABAD JUNCTION", code: "ADI" },
        { value: "PUNE JUNCTION", code: "PUNE" },
        { value: "JAIPUR JUNCTION", code: "JP" },
        { value: "LUCKNOW", code: "LKO" },
        { value: "KANPUR CENTRAL", code: "CNB" },
        { value: "VARANASI JUNCTION", code: "BSB" },
        { value: "HOWRAH JUNCTION", code: "HWH" },
        { value: "SECUNDERABAD JUNCTION", code: "SC" },
        { value: "NAGPUR", code: "NGP" },
        { value: "PATNA JUNCTION", code: "PNBE" },
        { value: "GUWAHATI", code: "GHY" },
        { value: "THIRUVANANTHAPURAM CENTRAL", code: "TVC" },
    ];
}

export async function GET(request: Request) {
    const requestURL = new URL(request.url);
    const search = requestURL.searchParams;
    const searchString = search.get("search")
        ? (search.get("search") as string).toLowerCase().trim()
        : null;

    try {
        const allStations = await getAllStations();

        let filteredStations: RailwayStation[];

        if (!searchString) {
            // Возвращаем популярные станции когда нет поиска
            filteredStations = allStations
                .filter(station => isPopularStation(station))
                .slice(0, 20);
        } else {
            // Поиск станций
            filteredStations = allStations
                .filter(station => {
                    const stationValue = String(station.value || '').toLowerCase();
                    const stationCode = String(station.code || '').toLowerCase();
                    return stationValue.includes(searchString) || stationCode.includes(searchString);
                })
                .sort((a, b) => {
                    const aValue = String(a.value || '').toLowerCase();
                    const bValue = String(b.value || '').toLowerCase();

                    // Сначала сортируем по точному совпадению с началом названия
                    const aStartsWith = aValue.startsWith(searchString);
                    const bStartsWith = bValue.startsWith(searchString);

                    if (aStartsWith && !bStartsWith) return -1;
                    if (!aStartsWith && bStartsWith) return 1;

                    // Затем по длине названия
                    return aValue.length - bValue.length;
                })
                .slice(0, 20);
        }

        // Возвращаем в формате совместимом с вашим текущим API
        return NextResponse.json(
            filteredStations.map(station => ({
                value: station.value,
                code: station.code
            }))
        );
    } catch (error) {
        console.error('Error in API route:', error);

        // Возвращаем fallback данные в случае ошибки
        return NextResponse.json(
            getFallbackStations().slice(0, 20).map(station => ({
                value: station.value,
                code: station.code
            }))
        );
    }
}