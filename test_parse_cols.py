import pandas as pd

df_raw = pd.read_excel('Book1.xlsx', sheet_name='Sheet2', header=None)
print("Row 1 (Header):")
print(df_raw.iloc[1].tolist())

print("\nRow 2 (KAM):")
print(df_raw.iloc[2].tolist())

print("\nRow 10 (Customer):")
print(df_raw.iloc[10].tolist())
