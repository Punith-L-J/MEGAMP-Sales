import pandas as pd
import numpy as np
from datetime import datetime, timedelta

def parse_book1():
    df = pd.read_excel('Book1.xlsx', sheet_name='Sheet2', header=1)
    
    # Remove rows where the first column is NaN, 'Total', or 'Total Collected'
    df = df[~df.iloc[:, 0].astype(str).str.strip().isin(['nan', 'Total', 'Total Collected'])]
    df = df.dropna(subset=[df.columns[0]])
    
    # Reset index after filtering
    df = df.reset_index(drop=True)
    
    # Rename columns to match expected names if possible
    column_rename = {
        df.columns[0]: 'KAM',  # Assuming first column is KAM/Customer
        df.columns[1]: 'Payment Received',
        df.columns[2]: 'Target Amount',
        df.columns[3]: 'Quantity Target',
    }
    
    df = df.rename(columns=column_rename)
    
    # Add a default date if not present
    if 'Date' not in df.columns:
        df['Date'] = datetime(2026, 5, 1).strftime('%Y-%m-%d')
    
    # Export the exact data without adding fake values
    df.to_excel('dummy_sales_data.xlsx', index=False)
    print(f"Exported {len(df)} records to dummy_sales_data.xlsx with columns: {list(df.columns)}")

parse_book1()
