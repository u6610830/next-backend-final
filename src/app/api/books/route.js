import { NextResponse } from "next/server";
import { getClientPromise } from "@/lib/mongodb";
import corsHeaders from "@/lib/cors";

export async function GET() {
  try {

    const client = await getClientPromise();
    const db = client.db("wad-01");

    const books = await db.collection("books").find({}).toArray();

    return NextResponse.json(books, {
      status: 200,
      headers: corsHeaders
    });

  } catch (error) {

    console.log(error);

    return NextResponse.json(
      { message: "Error fetching books" },
      { status: 500, headers: corsHeaders }
    );

  }
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}